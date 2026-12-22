import pytest
from fastapi.testclient import TestClient

from app.services import game
from app.services.truth_sheet import load_truth_sheet
from tests.conftest import collect_everything

SECRET = load_truth_sheet("case1", "victim").hides[0].fact
RECEIPT = "ev_bank_transfer_receipt"


class FakeLLM:
    def __init__(self):
        self.calls = []

    def __call__(self, system_prompt, history, message):
        self.calls.append(
            {"prompt": system_prompt, "history": history, "message": message}
        )
        return "hello"


class Game:
    def __init__(self, client: TestClient):
        self.client = client
        self.session_id = client.post("/sessions", json={"case_id": "case1"}).json()[
            "id"
        ]
        self.url = f"/sessions/{self.session_id}"

    def explore(self):
        collect_everything(self.client, self.session_id)

    def chat(self, message="Hi", character_id="victim"):
        return self.client.post(
            f"{self.url}/chat",
            json={"character_id": character_id, "message": message},
        )

    def present(self, evidence_id=RECEIPT):
        return self.client.post(
            f"{self.url}/present",
            json={"character_id": "victim", "evidence_id": evidence_id},
        )


@pytest.fixture(autouse=True)
def llm(migrated_db, monkeypatch):
    fake = FakeLLM()
    monkeypatch.setattr(game, "generate_reply", fake)
    return fake


@pytest.fixture
def play(player):
    return Game(player)


def test_chat_ok(play):
    response = play.chat()

    assert response.status_code == 200
    assert response.json() == {"reply": "hello", "breakthrough": False}


def test_chat_history_saved(play, llm):
    play.chat("First")
    play.chat("Second")

    saved = play.client.get(f"{play.url}/chat/victim").json()

    assert [m["content"] for m in saved] == ["First", "hello", "Second", "hello"]
    assert [m.content for m in llm.calls[1]["history"]] == ["First", "hello"]


def test_chat_unknown_character(play):
    assert play.chat(character_id="nobody").status_code == 404


@pytest.mark.parametrize(
    "character_id, message",
    [("../../.env", "Hi"), ("victim", ""), ("victim", "x" * 501)],
)
def test_chat_invalid(play, character_id, message):
    assert play.chat(message, character_id).status_code == 422


def test_present_uncollected_evidence_rejected(play, llm):
    response = play.present()

    assert response.status_code == 403
    assert llm.calls == []


def test_present_unlocks_secret(play, llm):
    play.chat()
    assert SECRET not in llm.calls[-1]["prompt"]

    play.explore()
    response = play.present()
    play.chat()

    assert response.status_code == 200
    assert response.json()["breakthrough"] is True
    assert "Online banking transfer receipt" in llm.calls[1]["message"]
    assert SECRET in llm.calls[-1]["prompt"]


def test_present_twice_ok(play):
    play.explore()

    play.present()
    second = play.present()

    assert second.status_code == 200
    assert second.json()["breakthrough"] is False


def test_secret_stays_locked_in_other_session(play, llm):
    play.explore()
    play.present()
    other = Game(play.client)

    other.chat()

    assert SECRET not in llm.calls[-1]["prompt"]
