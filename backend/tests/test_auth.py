import uuid
from datetime import timedelta

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import select

from app.api.deps import COOKIE_NAME
from app.core.db import SessionLocal
from app.main import app
from app.models import AuthToken, User
from app.services import auth

PASSWORD = "correct-horse"


@pytest.fixture
def client(migrated_db):
    return TestClient(app)


@pytest.fixture
def username(migrated_db):
    name = f"t_{uuid.uuid4().hex[:8]}"
    with SessionLocal() as db:
        auth.create_user(db, name, PASSWORD)
    return name


def login(client, username, password=PASSWORD):
    return client.post("/auth/login", json={"username": username, "password": password})


def test_login_ok(client, username):
    response = login(client, username)

    assert response.status_code == 200
    assert response.json() == {
        "username": username,
        "role": "player",
        "consented": False,
    }
    assert "httponly" in response.headers["set-cookie"].lower()
    assert client.get("/auth/me").json()["username"] == username


def test_password_is_hashed(username):
    with SessionLocal() as db:
        user = db.scalar(select(User).where(User.username == username))

    assert user.password_hash != PASSWORD
    assert user.password_hash.startswith("$argon2")


@pytest.mark.parametrize("name, password", [("known", "wrong123"), ("nobody99", "x")])
def test_invalid_login_same_message(client, username, name, password):
    response = login(client, username if name == "known" else name, password)

    assert response.status_code == 401
    assert response.json()["detail"] == "Invalid username or password"


def test_empty_fields(client):
    assert login(client, "", "").status_code == 422


def test_lockout_after_five_failures(client, username):
    for _ in range(4):
        assert login(client, username, "wrong").status_code == 401

    assert login(client, username, "wrong").status_code == 429
    assert login(client, username).status_code == 429


def test_lock_expires(client, username):
    for _ in range(5):
        login(client, username, "wrong")
    with SessionLocal() as db:
        user = db.scalar(select(User).where(User.username == username))
        user.locked_until = auth.now() - timedelta(seconds=1)
        db.commit()

    assert login(client, username).status_code == 200


def test_me_requires_login(client):
    assert client.get("/auth/me").status_code == 401


def test_logout_revokes_token(client, username):
    login(client, username)
    token = client.cookies[COOKIE_NAME]

    assert client.post("/auth/logout").status_code == 204
    client.cookies.set(COOKIE_NAME, token)
    assert client.get("/auth/me").status_code == 401


def test_expired_token(client, username):
    login(client, username)
    with SessionLocal() as db:
        row = db.get(AuthToken, auth.hash_token(client.cookies[COOKIE_NAME]))
        row.expires_at = auth.now() - timedelta(seconds=1)
        db.commit()

    assert client.get("/auth/me").status_code == 401


def test_token_stored_hashed(client, username):
    login(client, username)
    token = client.cookies[COOKIE_NAME]

    with SessionLocal() as db:
        assert db.get(AuthToken, token) is None
        assert db.get(AuthToken, auth.hash_token(token)) is not None


def test_consent(client, username):
    login(client, username)

    first = client.post("/auth/consent")
    second = client.post("/auth/consent")

    assert first.json()["consented"] is True
    assert second.status_code == 200
    assert client.get("/auth/me").json()["consented"] is True


def test_consent_requires_login(client):
    assert client.post("/auth/consent").status_code == 401
