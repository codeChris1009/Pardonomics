"""HTTP fetching with an on-disk cache, bounded retries, and cache fallback."""

from __future__ import annotations

import logging
import time
import urllib.error
import urllib.request
from pathlib import Path

from pardonomics.config import (
    DEFAULT_USER_AGENT,
    HTTP_TIMEOUT_S,
    MAX_RETRY_AFTER_S,
    RAW_DIR,
    REFUSED_CACHE_MAX_AGE_S,
)

log = logging.getLogger(__name__)

ATTEMPTS = 3
"""Tries per URL for transient failures (timeouts, 429, 5xx)."""
BACKOFF_S = 5
"""Base delay between attempts; doubles each retry."""


class FetchError(RuntimeError):
    pass


def _get(url: str, accept: str, user_agent: str) -> bytes:
    req = urllib.request.Request(url, headers={"User-Agent": user_agent, "Accept": accept})
    with urllib.request.urlopen(req, timeout=HTTP_TIMEOUT_S) as resp:
        body: bytes = resp.read()
    return body


def _delay(error: Exception, attempt: int) -> float | None:
    """Seconds to wait before retrying `error`, or None when it is not transient."""
    if isinstance(error, urllib.error.HTTPError):
        if error.code == 429:
            retry_after = str(error.headers.get("Retry-After") or "60")
            return min(int(retry_after) if retry_after.isdigit() else 60, MAX_RETRY_AFTER_S)
        return BACKOFF_S * (1 << attempt) if error.code >= 500 else None
    return BACKOFF_S * (1 << attempt)


def _covers_refusal(error: Exception, path: Path) -> bool:
    """Whether `error` is a 403 and `path` was downloaded recently enough to stand in."""
    return (
        isinstance(error, urllib.error.HTTPError)
        and error.code == 403
        and path.exists()
        and time.time() - path.stat().st_mtime <= REFUSED_CACHE_MAX_AGE_S
    )


def fetch(
    url: str,
    cache_name: str,
    *,
    accept: str = "*/*",
    user_agent: str = DEFAULT_USER_AGENT,
    offline: bool = False,
    cache_dir: Path = RAW_DIR,
) -> bytes:
    """Return the body of `url`, refreshing `cache_dir/cache_name`.

    With `offline=True` only the cache is read. When every attempt fails the cached copy is
    used if present, so a flaky upstream does not block the scheduled build. A 403 means the
    server refuses this client (FRED does it to some GitHub runners), so it is not retried and
    a recent cached copy is used; without one it is raised, so a lasting block cannot go
    unnoticed. Any other 4xx except 429 is raised immediately: the URL is wrong, and stale data
    would hide that.
    """
    path = cache_dir / cache_name
    if offline:
        if not path.exists():
            raise FetchError(f"offline and no cache for {cache_name}")
        return path.read_bytes()
    last: Exception | None = None
    for attempt in range(ATTEMPTS):
        try:
            body = _get(url, accept, user_agent)
        except (urllib.error.URLError, TimeoutError, ConnectionError) as e:
            last = e
            wait = _delay(e, attempt)
            if wait is None:
                if _covers_refusal(e, path):
                    log.warning("fetch %s refused (%s); using cache", url, e)
                    return path.read_bytes()
                raise
            if attempt + 1 < ATTEMPTS:
                log.warning("fetch %s failed (%s); retry in %ss", url, e, wait)
                time.sleep(wait)
            continue
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_bytes(body)
        return body
    if path.exists():
        log.warning("fetch %s failed %d times (%s); using cache", url, ATTEMPTS, last)
        return path.read_bytes()
    raise FetchError(f"{url}: {last}") from last
