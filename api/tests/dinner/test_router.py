from __future__ import annotations

from fastapi.testclient import TestClient


def test_dinner_starts_1987(client: TestClient) -> None:
    rows = client.get("/api/v1/dinner").json()
    assert rows[0]["year"] == 1987 and all(r["nominal"] > 0 for r in rows)
