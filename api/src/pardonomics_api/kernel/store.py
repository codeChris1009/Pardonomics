"""Read-only access to the pipeline's JSON outputs.

Two backends, chosen per request:
- `AssetsStore`: on Cloudflare Workers the JSON ships inside the static-asset bundle
  (`/data/*.json`), read through the `ASSETS` binding
- `FileStore`: local development and tests read `web/public/data/` from disk

Parsed documents are cached per process (per Worker isolate); data only changes on deploy.
"""

from __future__ import annotations

import json
import os
from abc import ABC, abstractmethod
from pathlib import Path
from typing import Any, Final

from fastapi import Request

from pardonomics_api.kernel.errors import DataUnavailable

DATASETS: Final = frozenset(
    {"years", "indicators", "terms", "records", "reading", "dinner", "meta"}
)
"""Names of the JSON documents the pipeline publishes."""
DEFAULT_DATA_DIR = Path(__file__).resolve().parents[4] / "web" / "public" / "data"
"""Pipeline output directory in the monorepo."""
ASSET_ORIGIN = "https://assets.local"
"""Any origin works for the ASSETS binding; only the path is used."""

_cache: dict[str, Any] = {}


class DataStore(ABC):
    @abstractmethod
    async def _read(self, name: str) -> str: ...

    async def get(self, name: str) -> Any:
        """Return the parsed document; JSON values are typed by each slice's schemas."""
        if name not in DATASETS:
            raise KeyError(name)
        if name not in _cache:
            _cache[name] = json.loads(await self._read(name))
        return _cache[name]


class FileStore(DataStore):
    def __init__(self, directory: Path) -> None:
        self.directory = directory

    async def _read(self, name: str) -> str:
        path = self.directory / f"{name}.json"
        if not path.exists():
            raise DataUnavailable(name)
        return path.read_text(encoding="utf-8")


class AssetsStore(DataStore):
    def __init__(self, assets: Any) -> None:
        # `assets` is the JS ASSETS binding proxied by Pyodide; it has no Python type stubs.
        self.assets = assets

    async def _read(self, name: str) -> str:
        resp = await self.assets.fetch(f"{ASSET_ORIGIN}/data/{name}.json")
        if resp.status != 200:
            raise DataUnavailable(name)
        text: str = await resp.text()
        return text


def get_store(request: Request) -> DataStore:
    """FastAPI dependency: Workers env when present, local files otherwise."""
    env = request.scope.get("env")
    assets = getattr(env, "ASSETS", None) if env is not None else None
    if assets is not None:
        return AssetsStore(assets)
    return FileStore(Path(os.environ.get("PARDONOMICS_DATA_DIR", DEFAULT_DATA_DIR)))


def clear_cache() -> None:
    _cache.clear()
