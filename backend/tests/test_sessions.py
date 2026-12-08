import uuid

import pytest
from fastapi.testclient import TestClient

from app.core.db import SessionLocal
from app.main import app
from app.models import GameSession

client = TestClient(app)


@pytest.fixture(autouse=True)
def db(migrated_db):
    pass


def test_create_session():
    response = client.post("/sessions", json={"case_id": "case1"})

    assert response.status_code == 201
    body = response.json()
    assert body["case_id"] == "case1"
    assert body["variant"] == "A"

    with SessionLocal() as db:
        saved = db.get(GameSession, uuid.UUID(body["id"]))
    assert saved is not None
    assert saved.started_at is not None


def test_create_session_unknown_case():
    response = client.post("/sessions", json={"case_id": "case99"})

    assert response.status_code == 404


def test_create_session_rejects_path():
    response = client.post("/sessions", json={"case_id": "../secrets"})

    assert response.status_code == 422


def new_session_id():
    return client.post("/sessions", json={"case_id": "case1"}).json()["id"]


def test_explore_returns_location_evidence():
    session_id = new_session_id()

    response = client.post(
        f"/sessions/{session_id}/explore", json={"location": "aina_laptop"}
    )

    assert response.status_code == 200
    assert [e["id"] for e in response.json()] == ["ev_ssm_search"]
    assert "purpose" not in response.json()[0]


def test_explore_twice_collects_once():
    session_id = new_session_id()
    url = f"/sessions/{session_id}/explore"

    client.post(url, json={"location": "desk"})
    second = client.post(url, json={"location": "desk"})
    collected = client.get(f"/sessions/{session_id}/evidence").json()

    assert second.status_code == 200
    assert [e["id"] for e in collected] == ["ev_offer_letter"]


def test_evidence_empty_before_explore():
    session_id = new_session_id()

    response = client.get(f"/sessions/{session_id}/evidence")

    assert response.json() == []


def test_explore_unknown_session():
    response = client.post(
        f"/sessions/{uuid.uuid4()}/explore", json={"location": "desk"}
    )

    assert response.status_code == 404


def test_explore_invalid_location():
    session_id = new_session_id()

    response = client.post(
        f"/sessions/{session_id}/explore", json={"location": "scammer_phone"}
    )

    assert response.status_code == 422
