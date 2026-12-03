from __future__ import annotations

from fastapi.testclient import TestClient


def test_latest_reading(client: TestClient) -> None:
    body = client.get("/api/v1/reading/latest").json()
    assert body["bullish"] + body["bearish"] <= len(body["signals"])
    assert "not investment advice" in body["disclaimer"].lower()
