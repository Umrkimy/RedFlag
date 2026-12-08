import uuid
from pathlib import Path

import pytest
from alembic import command
from alembic.config import Config
from fastapi.testclient import TestClient

from app.core.db import SessionLocal
from app.main import app
from app.services import auth

BACKEND_DIR = Path(__file__).parent.parent
PASSWORD = "correct-horse"


@pytest.fixture(scope="session")
def migrated_db():
    command.upgrade(Config(str(BACKEND_DIR / "alembic.ini")), "head")


def make_player(consent: bool = True) -> TestClient:
    username = f"t_{uuid.uuid4().hex[:8]}"
    with SessionLocal() as db:
        user = auth.create_user(db, username, PASSWORD)
        if consent:
            auth.give_consent(db, user)

    client = TestClient(app)
    client.post("/auth/login", json={"username": username, "password": PASSWORD})
    return client


@pytest.fixture
def player(migrated_db) -> TestClient:
    return make_player()
