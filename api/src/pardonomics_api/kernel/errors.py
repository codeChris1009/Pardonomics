"""App-wide error types and their HTTP mapping."""

from __future__ import annotations

from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse


class DataUnavailable(RuntimeError):
    """A pipeline JSON document is missing from the deployment."""


class NotFound(LookupError):
    """A requested resource (year, indicator id) does not exist."""


def install(app: FastAPI) -> None:
    @app.exception_handler(NotFound)
    async def _not_found(_: Request, exc: NotFound) -> JSONResponse:
        return JSONResponse(status_code=404, content={"detail": str(exc)})

    @app.exception_handler(DataUnavailable)
    async def _unavailable(_: Request, exc: DataUnavailable) -> JSONResponse:
        return JSONResponse(status_code=503, content={"detail": f"dataset {exc} unavailable"})
