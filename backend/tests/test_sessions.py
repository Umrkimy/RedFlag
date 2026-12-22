import uuid

import pytest
from fastapi.testclient import TestClient

from app.core.db import SessionLocal
from app.main import app
from app.models import GameSession
from tests.conftest import LAPTOP_PIN, make_player


def new_session_id(client):
    return client.post("/sessions", json={"case_id": "case1"}).json()["id"]


def test_create_session(player):
    response = player.post("/sessions", json={"case_id": "case1"})

    assert response.status_code == 201
    body = response.json()
    assert body["case_id"] == "case1"
    assert body["variant"] == "A"

    with SessionLocal() as db:
        saved = db.get(GameSession, uuid.UUID(body["id"]))
    assert saved is not None
    assert saved.started_at is not None


def test_create_session_requires_login(migrated_db):
    response = TestClient(app).post("/sessions", json={"case_id": "case1"})

    assert response.status_code == 401


def test_create_session_requires_consent(migrated_db):
    client = make_player(consent=False)

    response = client.post("/sessions", json={"case_id": "case1"})

    assert response.status_code == 403
    assert response.json()["detail"] == "Consent required"


def test_create_session_unknown_case(player):
    response = player.post("/sessions", json={"case_id": "case99"})

    assert response.status_code == 404


def test_create_session_rejects_path(player):
    response = player.post("/sessions", json={"case_id": "../secrets"})

    assert response.status_code == 422


def test_other_player_cannot_open_session(player):
    session_id = new_session_id(player)
    other = make_player()

    explore = other.post(f"/sessions/{session_id}/explore", json={"location": "desk"})
    evidence = other.get(f"/sessions/{session_id}/evidence")

    assert explore.status_code == 404
    assert evidence.status_code == 404


def test_explore_returns_location_evidence(player):
    session_id = new_session_id(player)

    response = player.post(
        f"/sessions/{session_id}/explore",
        json={"location": "aina_laptop", "code": LAPTOP_PIN},
    )

    assert response.status_code == 200
    assert [e["id"] for e in response.json()] == ["ev_ssm_search"]
    assert "purpose" not in response.json()[0]


@pytest.mark.parametrize("code", [None, "0000"])
def test_locked_laptop_needs_pin(player, code):
    session_id = new_session_id(player)

    response = player.post(
        f"/sessions/{session_id}/explore",
        json={"location": "aina_laptop", "code": code},
    )
    evidence = player.get(f"/sessions/{session_id}/evidence")

    assert response.status_code == 403
    assert evidence.json() == []


def test_explore_one_spot(player):
    session_id = new_session_id(player)

    response = player.post(
        f"/sessions/{session_id}/explore",
        json={"location": "aina_phone", "spot": "telegram"},
    )

    assert {e["spot"] for e in response.json()} == {"telegram"}
    assert len(response.json()) == 2


def test_explore_twice_collects_once(player):
    session_id = new_session_id(player)
    url = f"/sessions/{session_id}/explore"

    player.post(url, json={"location": "desk"})
    second = player.post(url, json={"location": "desk"})
    collected = player.get(f"/sessions/{session_id}/evidence").json()

    assert second.status_code == 200
    assert [e["id"] for e in collected] == ["ev_offer_letter"]


def test_evidence_empty_before_explore(player):
    session_id = new_session_id(player)

    response = player.get(f"/sessions/{session_id}/evidence")

    assert response.json() == []


def test_explore_unknown_session(player):
    response = player.post(
        f"/sessions/{uuid.uuid4()}/explore", json={"location": "desk"}
    )

    assert response.status_code == 404


def test_explore_invalid_location(player):
    session_id = new_session_id(player)

    response = player.post(
        f"/sessions/{session_id}/explore", json={"location": "scammer_phone"}
    )

    assert response.status_code == 422
