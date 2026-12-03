"""Cloudflare Python Workers entrypoint. `workers` only exists inside the Workers runtime;
run locally with `uv run uvicorn pardonomics_api.app:app --app-dir src`."""

from workers import asgi

from pardonomics_api.app import app

Default = asgi.entrypoint(app)
