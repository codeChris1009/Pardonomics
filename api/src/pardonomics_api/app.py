"""FastAPI application: mounts every feature slice under /api/v1 and Scalar docs at /api/docs."""

from __future__ import annotations

from collections.abc import Awaitable, Callable

from fastapi import FastAPI, Request, Response
from fastapi.responses import HTMLResponse
from scalar_fastapi import AgentScalarConfig, get_scalar_api_reference

from pardonomics_api.features.dinner.router import router as dinner_router
from pardonomics_api.features.indicators.router import router as indicators_router
from pardonomics_api.features.meta.router import router as meta_router
from pardonomics_api.features.presidents.router import router as presidents_router
from pardonomics_api.features.reading.router import router as reading_router
from pardonomics_api.features.records.router import router as records_router
from pardonomics_api.features.turkeys.router import router as turkeys_router
from pardonomics_api.kernel import errors

API_PREFIX = "/api/v1"
"""Versioned path prefix for every slice."""
OPENAPI_URL = "/api/openapi.json"
"""OpenAPI document path (read by Scalar)."""
CACHE_CONTROL = "public, max-age=300, s-maxage=3600"
"""Data only changes on deploy; let browsers and Cloudflare's edge cache responses."""

DESCRIPTION = """
**Pardonomics 火雞經濟學** public API.

White House turkey pardons (1987-), ceremony speech metrics, AFBF Thanksgiving dinner costs,
and what markets did 1 week to 12 months after each Thanksgiving, plus ~115 indicators each
graded against multiple-testing-corrected statistics.

Pipeline: **Turquant** (turkey factors) -> **Turketrics** (tests)
-> **GobbleAlpha** (excess return).
For entertainment and education, not investment advice.
"""


def create_app() -> FastAPI:
    app = FastAPI(
        title="Pardonomics API",
        version="1.0.0",
        description=DESCRIPTION,
        openapi_url=OPENAPI_URL,
        docs_url=None,
        redoc_url=None,
        license_info={"name": "MIT"},
    )
    errors.install(app)
    for router in (
        turkeys_router,
        indicators_router,
        presidents_router,
        reading_router,
        records_router,
        dinner_router,
        meta_router,
    ):
        app.include_router(router, prefix=API_PREFIX)

    @app.middleware("http")
    async def cache_headers(
        request: Request, call_next: Callable[[Request], Awaitable[Response]]
    ) -> Response:
        response = await call_next(request)
        if request.method == "GET" and response.status_code == 200:
            response.headers.setdefault("Cache-Control", CACHE_CONTROL)
        return response

    @app.get("/api/health", tags=["meta"], summary="Liveness probe")
    async def health() -> dict[str, str]:
        return {"status": "ok"}

    @app.get("/api/docs", include_in_schema=False)
    async def scalar_docs() -> HTMLResponse:
        return get_scalar_api_reference(
            openapi_url=OPENAPI_URL,
            title="Pardonomics API",
            telemetry=False,
            agent=AgentScalarConfig(disabled=True),
            default_open_all_tags=True,
        )

    return app


app = create_app()
"""Module-level ASGI app for uvicorn and the Workers entrypoint."""
