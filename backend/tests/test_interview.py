import pytest
from fastapi.testclient import TestClient

from app.main import app
from app.services import game
from app.services.truth_sheet import load_truth_sheet

client = TestClient(app)

SECRET = load_truth_sheet("case1", "victim").hides[0].fact


class FakeLLM:
    def __init__(self):
        self.calls = []

    def __call__(self, system_prompt, history, message):
        self.calls.append(
            {"prompt": system_prompt, "history": history, "message": message}
        )
        return "hello"


@pytest.fixture(autouse=True)
def llm(migrated_db, monkeypatch):
    fake = FakeLLM()
    monkeypatch.setattr(game, "generate_reply", fake)
    return fake


@pytest.fixture
def session_id():
    return client.post("/sessions", json={"case_id": "case1"}).json()["id"]


def chat(session_id, message="Hi", character_id="victim"):
    return client.post(
        f"/sessions/{session_id}/chat",
        json={"character_id": character_id, "message": message},
    )


def present(session_id, evidence_id="ev_bank_transfer_receipt"):
    return client.post(
        f"/sessions/{session_id}/present",
        json={"character_id": "victim", "evidence_id": evidence_id},
    )


def test_chat_ok(session_id):
    response = chat(session_id)

    assert response.status_code == 200
    assert response.json() == {"reply": "hello"}


def test_chat_history_saved(session_id, llm):
    chat(session_id, "First")
    chat(session_id, "Second")

    saved = client.get(f"/sessions/{session_id}/chat/victim").json()

    assert [m["content"] for m in saved] == ["First", "hello", "Second", "hello"]
    assert [m.content for m in llm.calls[1]["history"]] == ["First", "hello"]


def test_chat_unknown_character(session_id):
    assert chat(session_id, character_id="nobody").status_code == 404


@pytest.mark.parametrize(
    "character_id, message",
    [("../../.env", "Hi"), ("victim", ""), ("victim", "x" * 501)],
)
def test_chat_invalid(session_id, character_id, message):
    assert chat(session_id, message, character_id).status_code == 422


def test_present_uncollected_evidence_rejected(session_id, llm):
    response = present(session_id)

    assert response.status_code == 403
    assert llm.calls == []


def test_present_unlocks_secret(session_id, llm):
    chat(session_id)
    assert SECRET not in llm.calls[-1]["prompt"]

    client.post(f"/sessions/{session_id}/explore", json={"location": "aina_phone"})
    response = present(session_id)
    chat(session_id)

    assert response.status_code == 200
    assert "Online banking transfer receipt" in llm.calls[1]["message"]
    assert SECRET in llm.calls[-1]["prompt"]


def test_present_twice_ok(session_id):
    client.post(f"/sessions/{session_id}/explore", json={"location": "aina_phone"})

    present(session_id)
    second = present(session_id)

    assert second.status_code == 200


def test_secret_stays_locked_in_other_session(session_id, llm):
    client.post(f"/sessions/{session_id}/explore", json={"location": "aina_phone"})
    present(session_id)
    other = client.post("/sessions", json={"case_id": "case1"}).json()["id"]

    chat(other)

    assert SECRET not in llm.calls[-1]["prompt"]
