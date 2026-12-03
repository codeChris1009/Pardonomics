from __future__ import annotations

from fastapi.testclient import TestClient


def test_terms_split_trump_terms(client: TestClient) -> None:
    rows = client.get("/api/v1/presidents").json()
    trump = [r for r in rows if r["president"] == "Donald Trump"]
    assert len(trump) == 2
    assert all(r["party"] == "R" for r in client.get("/api/v1/presidents?party=R").json())
