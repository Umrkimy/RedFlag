import uuid

import pytest
from fastapi.testclient import TestClient

from app.core.db import SessionLocal
from app.main import app
from app.models import GameSession, PresentedEvidence
from tests.conftest import CODES, LAPTOP_PIN, collect, make_player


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


def test_explore_hides_search_only_evidence(player):
    session_id = new_session_id(player)

    response = player.post(
        f"/sessions/{session_id}/explore",
        json={"location": "aina_laptop", "code": LAPTOP_PIN},
    )

    assert response.status_code == 200
    assert response.json() == []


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


@pytest.mark.parametrize("spot", ["telegram", "bank"])
def test_locked_spot_needs_code(player, spot):
    session_id = new_session_id(player)
    url = f"/sessions/{session_id}/explore"

    wrong = player.post(
        url, json={"location": "aina_phone", "spot": spot, "code": "0000"}
    )
    right = player.post(
        url, json={"location": "aina_phone", "spot": spot, "code": CODES[spot]}
    )
    again = player.post(url, json={"location": "aina_phone", "spot": spot})

    assert wrong.status_code == 403
    assert right.status_code == 200
    assert {e["spot"] for e in right.json()} == {spot}
    assert again.status_code == 200


def test_explore_whole_phone_skips_locked_spots(player):
    session_id = new_session_id(player)

    response = player.post(
        f"/sessions/{session_id}/explore", json={"location": "aina_phone"}
    )

    spots = {e["spot"] for e in response.json()}
    assert "telegram" not in spots
    assert "bank" not in spots
    assert "whatsapp" in spots


def test_explore_does_not_collect(player):
    session_id = new_session_id(player)

    player.post(f"/sessions/{session_id}/explore", json={"location": "desk"})
    collected = player.get(f"/sessions/{session_id}/evidence").json()

    assert collected == []


def test_collect_real_evidence_once(player):
    session_id = new_session_id(player)
    player.post(f"/sessions/{session_id}/explore", json={"location": "desk"})

    first = player.post(
        f"/sessions/{session_id}/collect", json={"evidence_id": "ev_offer_letter"}
    )
    collect(player, session_id, "ev_offer_letter")
    collected = player.get(f"/sessions/{session_id}/evidence").json()

    assert first.json() == {"correct": True, "points_left": 15}
    assert [e["id"] for e in collected] == ["ev_offer_letter"]


def test_collect_decoy_costs_one_point_once(player):
    session_id = new_session_id(player)
    player.post(f"/sessions/{session_id}/explore", json={"location": "desk"})
    url = f"/sessions/{session_id}/collect"

    first = player.post(url, json={"evidence_id": "dc_sticky"})
    second = player.post(url, json={"evidence_id": "dc_sticky"})
    collected = player.get(f"/sessions/{session_id}/evidence").json()

    assert first.json() == {"correct": False, "points_left": 14}
    assert second.json()["points_left"] == 14
    assert collected == []


def test_collect_before_opening_spot(player):
    session_id = new_session_id(player)

    response = player.post(
        f"/sessions/{session_id}/collect", json={"evidence_id": "ev_offer_letter"}
    )

    assert response.status_code == 403


def test_collect_unknown_evidence(player):
    session_id = new_session_id(player)

    response = player.post(
        f"/sessions/{session_id}/collect", json={"evidence_id": "ev_nothing"}
    )

    assert response.status_code == 404


def test_search_needs_open_browser(player):
    session_id = new_session_id(player)

    response = player.post(
        f"/sessions/{session_id}/search", json={"query": "Nexora Media"}
    )

    assert response.status_code == 403


@pytest.mark.parametrize(
    ("query", "found"), [("  NEXORA   media!", ["ev_ssm_search"]), ("Shopee", [])]
)
def test_search_finds_company(player, query, found):
    session_id = new_session_id(player)
    player.post(
        f"/sessions/{session_id}/explore",
        json={"location": "aina_laptop", "code": LAPTOP_PIN},
    )

    response = player.post(f"/sessions/{session_id}/search", json={"query": query})
    after = player.post(
        f"/sessions/{session_id}/explore", json={"location": "aina_laptop"}
    )

    assert [e["id"] for e in response.json()] == found
    assert [e["id"] for e in after.json()] == found


def test_receipt_revealed_after_presenting_withdrawals(player):
    session_id = new_session_id(player)
    url = f"/sessions/{session_id}/explore"
    body = {"location": "aina_phone", "spot": "gallery"}

    before = player.post(url, json=body).json()
    with SessionLocal() as db:
        db.add(
            PresentedEvidence(
                session_id=uuid.UUID(session_id),
                character_id="group_member",
                evidence_id="ev_payout_history",
            )
        )
        db.commit()
    after = player.post(url, json=body).json()

    assert "ev_vip_upgrade_receipt" not in [e["id"] for e in before]
    assert "ev_vip_upgrade_receipt" in [e["id"] for e in after]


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
