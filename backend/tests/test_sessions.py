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
