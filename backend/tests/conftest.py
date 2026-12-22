import uuid
from pathlib import Path

import pytest
from alembic import command
from alembic.config import Config
from fastapi.testclient import TestClient
from sqlalchemy import delete

from app.core.db import SessionLocal
from app.main import app
from app.models import PresentedEvidence, User
from app.services import assessment, auth
from app.services.evidence import load_evidence

BACKEND_DIR = Path(__file__).parent.parent
PASSWORD = "correct-horse"
CATALOGUE = load_evidence("case1")
LAPTOP_PIN = CATALOGUE.locks["aina_laptop"]
CODES = CATALOGUE.locks
REAL_IDS = [item.id for item in CATALOGUE.items if not item.decoy]


def open_everything(client: TestClient, session_id: str) -> None:
    url = f"/sessions/{session_id}"
    for spot in ("telegram", "bank"):
        client.post(
            f"{url}/explore",
            json={"location": "aina_phone", "spot": spot, "code": CODES[spot]},
        )
    client.post(f"{url}/explore", json={"location": "aina_phone"})
    client.post(f"{url}/explore", json={"location": "aina_laptop", "code": LAPTOP_PIN})
    client.post(f"{url}/explore", json={"location": "desk"})
    for item in CATALOGUE.items:
        for term in item.search[:1]:
            client.post(f"{url}/search", json={"query": term})
    with SessionLocal() as db:
        for item in CATALOGUE.items:
            if item.reveal_after and not db.get(
                PresentedEvidence,
                (uuid.UUID(session_id), "group_member", item.reveal_after),
            ):
                db.add(
                    PresentedEvidence(
                        session_id=uuid.UUID(session_id),
                        character_id="group_member",
                        evidence_id=item.reveal_after,
                    )
                )
        db.commit()


def collect(client: TestClient, session_id: str, *evidence_ids: str) -> None:
    for evidence_id in evidence_ids:
        client.post(
            f"/sessions/{session_id}/collect", json={"evidence_id": evidence_id}
        )


def tag_minimum(client: TestClient, session_id: str) -> None:
    url = f"/sessions/{session_id}"
    client.post(f"{url}/explore", json={"location": "aina_laptop", "code": LAPTOP_PIN})
    client.post(f"{url}/search", json={"query": "Nexora Media"})
    collect(client, session_id, "ev_ssm_search")
    for flag_id in ("rf_unregistered_company", "rf_bad_grammar", "rf_asks_for_tac"):
        client.post(
            f"{url}/tags", json={"evidence_id": "ev_ssm_search", "flag_id": flag_id}
        )


def collect_everything(client: TestClient, session_id: str) -> None:
    open_everything(client, session_id)
    collect(client, session_id, *REAL_IDS)


@pytest.fixture(scope="session")
def migrated_db():
    command.upgrade(Config(str(BACKEND_DIR / "alembic.ini")), "head")
    yield
    with SessionLocal() as db:
        db.execute(
            delete(User).where(User.username.regexp_match(r"^[tr]_[0-9a-f]{8}$"))
        )
        db.commit()


def pre_test_answers(user) -> dict[str, str]:
    return {q.id: "a" for q in assessment.assigned(user, assessment.PRE)}


def make_player(consent: bool = True, pre_test: bool = True) -> TestClient:
    username = f"t_{uuid.uuid4().hex[:8]}"
    with SessionLocal() as db:
        user = auth.create_user(db, username, PASSWORD)
        if consent:
            auth.give_consent(db, user)
        if pre_test:
            assessment.submit_pre_test(db, user, pre_test_answers(user))

    client = TestClient(app)
    client.post("/auth/login", json={"username": username, "password": PASSWORD})
    return client


@pytest.fixture
def player(migrated_db) -> TestClient:
    return make_player()
