from __future__ import annotations

from fastapi.testclient import TestClient


def test_list_turkeys_covers_every_year(client: TestClient) -> None:
    rows = client.get("/api/v1/turkeys").json()
    years = [r["year"] for r in rows]
    assert years[0] == 1987
    assert years == list(range(years[0], years[-1] + 1))


def test_filter_by_state_and_party(client: TestClient) -> None:
    rows = client.get("/api/v1/turkeys", params={"state": "mn"}).json()
    assert rows and all(r["state"] == "MN" for r in rows)
    rows = client.get("/api/v1/turkeys", params={"party": "D"}).json()
    assert {r["president"] for r in rows} == {"Bill Clinton", "Barack Obama", "Joe Biden"}


def test_year_detail_nests_ceremony_and_speech(client: TestClient) -> None:
    body = client.get("/api/v1/turkeys/2025").json()
    assert body["pardoned_name"] == "Gobble"
    assert body["ceremony"]["date"] == "2025-11-25"
    assert body["speech"]["laughter"] > 0
    assert set(body["returns"]["spx"]) == {"tw", "1m", "3m", "6m", "12m"}


def test_unknown_year_is_404(client: TestClient) -> None:
    assert client.get("/api/v1/turkeys/2099").status_code == 404
    assert client.get("/api/v1/turkeys/1900").status_code == 422
