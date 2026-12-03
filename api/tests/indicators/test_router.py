from __future__ import annotations

from fastapi.testclient import TestClient


def test_filter_by_family_and_grade(client: TestClient) -> None:
    rows = client.get("/api/v1/indicators", params={"family": "trend"}).json()
    assert rows and all(r["family"] == "trend" for r in rows)
    sig = client.get("/api/v1/indicators", params={"grade": "significant"}).json()
    assert all(r["q"] < 0.05 for r in sig)


def test_detail_has_chart(client: TestClient) -> None:
    body = client.get("/api/v1/indicators/trend.laughter").json()
    assert body["chart"]["type"] == "scatter"
    assert len(body["chart"]["points"]) == body["n"]


def test_unknown_indicator_is_404(client: TestClient) -> None:
    assert client.get("/api/v1/indicators/nope").status_code == 404


def test_bad_enum_is_422(client: TestClient) -> None:
    assert client.get("/api/v1/indicators", params={"grade": "amazing"}).status_code == 422
