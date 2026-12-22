import pytest

from app.models import User
from app.services import assessment
from tests.conftest import make_player, tag_minimum

ALL_FOUR = {f"s{n:02d}": 4 for n in range(1, 11)}
BANK = {q.id: q for t in assessment.load_questions().topics for q in t.questions}


def correct_answers(client, kind="pre-test") -> dict[str, str]:
    questions = client.get(f"/assessment/{kind}").json()
    return {q["id"]: BANK[q["id"]].answer for q in questions}


def finish_case(client):
    session_id = client.post("/sessions", json={"case_id": "case1"}).json()["id"]
    tag_minimum(client, session_id)
    client.post(f"/sessions/{session_id}/report", json={"answers": {}})


def do_post_test(client):
    answers = correct_answers(client, "post-test")
    return client.post("/assessment/post-test", json={"answers": answers})


def test_question_bank_is_valid():
    bank = assessment.load_questions()

    assert len(bank.topics) == 10
    assert len(bank.sus) == 10


def test_post_test_uses_different_questions():
    for user_id in range(1, 50):
        user = User(id=user_id)
        pre = {q.id for q in assessment.assigned(user, assessment.PRE)}
        post = {q.id for q in assessment.assigned(user, assessment.POST)}
        assert len(pre) == len(post) == 10
        assert not pre & post


def test_assignment_is_stable_per_player():
    user = User(id=7)

    assert assessment.assigned(user, assessment.PRE) == assessment.assigned(
        user, assessment.PRE
    )


@pytest.mark.parametrize(
    ("answers", "expected"),
    [
        ({f"s{n:02d}": 3 for n in range(1, 11)}, 50.0),
        ({f"s{n:02d}": 5 if n % 2 else 1 for n in range(1, 11)}, 100.0),
        ({f"s{n:02d}": 1 if n % 2 else 5 for n in range(1, 11)}, 0.0),
    ],
)
def test_sus_score(answers, expected):
    assert assessment.sus_score(answers) == expected


def test_test_hides_answers(player):
    body = player.get("/assessment/pre-test").json()

    assert len(body) == 10
    assert "answer" not in body[0]


def test_session_needs_pre_test(migrated_db):
    client = make_player(pre_test=False)

    response = client.post("/sessions", json={"case_id": "case1"})

    assert response.status_code == 403
    assert response.json()["detail"] == "Pre-test required"


def test_pre_test_once_only(migrated_db):
    client = make_player(pre_test=False)
    answers = correct_answers(client)

    first = client.post("/assessment/pre-test", json={"answers": answers})
    second = client.post("/assessment/pre-test", json={"answers": answers})

    assert first.status_code == 201
    assert first.json() == {
        "pre_test": True,
        "case_finished": False,
        "post_test": False,
        "sus": False,
    }
    assert second.status_code == 409


def test_pre_test_needs_every_answer(migrated_db):
    client = make_player(pre_test=False)
    answers = correct_answers(client)
    answers.popitem()

    response = client.post("/assessment/pre-test", json={"answers": answers})

    assert response.status_code == 422


def test_pre_test_rejects_post_test_questions(migrated_db):
    client = make_player(pre_test=False)

    response = client.post(
        "/assessment/pre-test", json={"answers": correct_answers(client, "post-test")}
    )

    assert response.status_code == 422


def test_pre_test_needs_consent(migrated_db):
    client = make_player(consent=False, pre_test=False)

    response = client.post(
        "/assessment/pre-test", json={"answers": correct_answers(client)}
    )

    assert response.status_code == 403


def test_post_test_needs_finished_case(player):
    assert do_post_test(player).status_code == 403


def test_post_test_compares_with_pre_test(player):
    finish_case(player)
    pre_ids = [q["id"] for q in player.get("/assessment/pre-test").json()]
    pre_score = sum(BANK[i].answer == "a" for i in pre_ids)

    response = do_post_test(player)

    assert response.status_code == 201
    assert response.json() == {
        "pre_score": pre_score,
        "post_score": 10,
        "max_score": 10,
    }


def test_sus_after_post_test(player):
    early = player.post("/assessment/sus", json={"answers": ALL_FOUR})
    finish_case(player)
    do_post_test(player)

    response = player.post("/assessment/sus", json={"answers": ALL_FOUR})

    assert early.status_code == 403
    assert response.status_code == 201
    assert response.json() == {
        "pre_test": True,
        "case_finished": True,
        "post_test": True,
        "sus": True,
    }


def test_sus_rejects_out_of_range(player):
    finish_case(player)
    do_post_test(player)

    response = player.post("/assessment/sus", json={"answers": {**ALL_FOUR, "s01": 6}})

    assert response.status_code == 422
