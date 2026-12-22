import uuid
from datetime import timedelta

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import select

from app.api.deps import COOKIE_NAME
from app.api.routes import auth as auth_routes
from app.core.db import SessionLocal
from app.main import app
from app.models import AuthToken, PasswordReset, User
from app.services import auth, mailer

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


def new_name() -> str:
    return f"r_{uuid.uuid4().hex[:8]}"


def sign_up(client, name=None, email=None, password=PASSWORD):
    name = name or new_name()
    email = email or f"{name}@example.com"
    return client.post(
        "/auth/register", json={"username": name, "email": email, "password": password}
    )


def test_register_logs_in(client):
    name = new_name()

    response = sign_up(client, name, f"{name.upper()}@Example.com")
    me = client.get("/auth/me")

    assert response.status_code == 201
    assert response.json() == {"username": name, "role": "player", "consented": False}
    assert me.json()["username"] == name
    with SessionLocal() as db:
        user = db.scalar(select(User).where(User.username == name))
        assert user.self_registered
        assert user.email == f"{name}@example.com"


def test_register_taken_username_ignores_case(client, username):
    assert sign_up(client, username.upper()).status_code == 409


def test_register_one_account_per_email(client):
    email = f"{new_name()}@example.com"
    first = sign_up(client, email=email)

    second = sign_up(client, email=email.upper())

    assert first.status_code == 201
    assert second.status_code == 409
    assert "email" in second.json()["detail"]


@pytest.mark.parametrize(
    ("name", "email", "password"),
    [
        ("ab", "a@example.com", PASSWORD),
        ("bad name!", "a@example.com", PASSWORD),
        ("good_name", "a@example.com", "short"),
        ("good_name", "not-an-email", PASSWORD),
    ],
)
def test_register_validation(client, name, email, password):
    assert sign_up(client, name, email, password).status_code == 422


def test_register_can_be_closed(client, monkeypatch):
    monkeypatch.setattr(auth_routes.settings, "allow_registration", False)

    assert sign_up(client).status_code == 403


def test_admin_created_users_are_not_self_registered(username):
    with SessionLocal() as db:
        user = db.scalar(select(User).where(User.username == username))
        assert not user.self_registered
        assert user.email is None


@pytest.fixture
def outbox(monkeypatch):
    sent = []
    monkeypatch.setattr(
        mailer, "send", lambda to, subject, body: sent.append((to, body))
    )
    return sent


def reset_token(body: str) -> str:
    return body.split("token=")[1].split()[0]


def test_forgot_unknown_email_looks_the_same(client, outbox):
    response = client.post("/auth/forgot", json={"email": "nobody@example.com"})

    assert response.status_code == 202
    assert outbox == []


def test_reset_password_flow(client, outbox):
    name = new_name()
    sign_up(client, name)
    client.post("/auth/forgot", json={"email": f"{name}@example.com"})
    token = reset_token(outbox[0][1])

    reset = client.post(
        "/auth/reset", json={"token": token, "password": "new-password-1"}
    )
    old_session = client.get("/auth/me")
    again = client.post(
        "/auth/reset", json={"token": token, "password": "new-password-2"}
    )

    assert outbox[0][0] == f"{name}@example.com"
    assert reset.status_code == 204
    assert old_session.status_code == 401
    assert again.status_code == 400
    assert login(client, name, "new-password-1").status_code == 200
    assert login(client, name, PASSWORD).status_code == 401


def test_forgot_has_a_cooldown(client, outbox):
    name = new_name()
    sign_up(client, name)

    client.post("/auth/forgot", json={"email": f"{name}@example.com"})
    client.post("/auth/forgot", json={"email": f"{name}@example.com"})

    assert len(outbox) == 1


def test_expired_reset_link(client, outbox):
    name = new_name()
    sign_up(client, name)
    client.post("/auth/forgot", json={"email": f"{name}@example.com"})
    token = reset_token(outbox[0][1])
    with SessionLocal() as db:
        reset = db.get(PasswordReset, auth.hash_token(token))
        reset.expires_at = auth.now() - timedelta(minutes=1)
        db.commit()

    response = client.post(
        "/auth/reset", json={"token": token, "password": "new-password-1"}
    )

    assert response.status_code == 400
