from __future__ import annotations

from fastapi.testclient import TestClient


def test_meta_and_cache_header(client: TestClient) -> None:
    res = client.get("/api/v1/meta")
    assert res.status_code == 200
    assert "max-age" in res.headers["cache-control"]
    assert res.json()["n_resamples"] > 0


def test_openapi_and_scalar_docs(client: TestClient) -> None:
    spec = client.get("/api/openapi.json").json()
    assert "/api/v1/turkeys/{year}" in spec["paths"]
    docs = client.get("/api/docs")
    assert docs.status_code == 200 and "api-reference" in docs.text
