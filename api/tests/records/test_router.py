from __future__ import annotations

from fastapi.testclient import TestClient


def test_heaviest_board_sorted(client: TestClient) -> None:
    boards = {b["id"]: b for b in client.get("/api/v1/records").json()}
    values = [e["value"] for e in boards["heaviest"]["entries"]]
    assert values == sorted(values, reverse=True)
