import pytest

from app.services import truth_sheet
from app.services.answer_key import load_answer_key
from app.services.board import score
from app.services.evidence import load_evidence
from tests.conftest import REAL_IDS, collect_everything, tag_minimum

CASES = [p.name for p in truth_sheet.CASES_DIR.iterdir() if p.is_dir()]


def collect_all(client):
    session_id = client.post("/sessions", json={"case_id": "case1"}).json()["id"]
    collect_everything(client, session_id)
    return session_id


def tag(client, session_id, evidence_id, flag_id):
    return client.post(
        f"/sessions/{session_id}/tags",
        json={"evidence_id": evidence_id, "flag_id": flag_id},
    )


@pytest.mark.parametrize("case_id", CASES)
def test_answer_key_references_exist(case_id):
    key = load_answer_key(case_id)

    missing = key.evidence_refs() - load_evidence(case_id).ids()
    assert not missing, f"answer key references unknown evidence: {missing}"


def test_score_perfect_run():
    key = load_answer_key("case1")
    tagged = [(f.evidence[0], f.id) for f in key.flags]
    answers = {q.id: q.answer for q in key.questions}

    result = score(key, tagged, answers)

    assert result.score == 100
    assert result.wrong_tags == 0


def test_score_penalises_wrong_tags():
    key = load_answer_key("case1")
    tagged = [
        ("ev_bank_security_sms", "rf_upfront_fee"),
        ("ev_job_ad", "rf_bad_grammar"),
    ]

    result = score(key, tagged, {})

    assert result.score == 0
    assert result.flags_found == 0
    assert result.wrong_tags == 2


def test_score_counts_each_flag_once():
    key = load_answer_key("case1")
    tagged = [
        ("ev_job_ad", "rf_unrealistic_pay"),
        ("ev_offer_letter", "rf_unrealistic_pay"),
    ]

    result = score(key, tagged, {})

    assert result.flags_found == 1
    assert result.score == 6


def test_board_hides_answers(player):
    session_id = collect_all(player)

    body = player.get(f"/sessions/{session_id}/board").json()

    assert body["points_left"] == body["total_points"] == 15
    assert "rf_bad_grammar" in [f["id"] for f in body["flags"]]
    assert "answer" not in body["questions"][0]
    assert "evidence" not in body["flags"][0]


def test_tag_costs_a_point(player):
    session_id = collect_all(player)

    response = tag(player, session_id, "ev_job_ad", "rf_unrealistic_pay")

    assert response.status_code == 201
    assert response.json()["points_left"] == 14
    assert response.json()["tags"] == [
        {"evidence_id": "ev_job_ad", "flag_id": "rf_unrealistic_pay"}
    ]


def test_same_tag_twice_costs_once(player):
    session_id = collect_all(player)

    tag(player, session_id, "ev_job_ad", "rf_unrealistic_pay")
    response = tag(player, session_id, "ev_job_ad", "rf_unrealistic_pay")

    assert response.json()["points_left"] == 14


def test_untag_does_not_refund(player):
    session_id = collect_all(player)
    tag(player, session_id, "ev_job_ad", "rf_unrealistic_pay")

    response = player.delete(
        f"/sessions/{session_id}/tags/ev_job_ad/rf_unrealistic_pay"
    )

    assert response.status_code == 200
    assert response.json()["tags"] == []
    assert response.json()["points_left"] == 14


def test_tag_needs_collected_evidence(player):
    session_id = player.post("/sessions", json={"case_id": "case1"}).json()["id"]

    response = tag(player, session_id, "ev_job_ad", "rf_unrealistic_pay")

    assert response.status_code == 403


def test_tag_unknown_flag(player):
    session_id = collect_all(player)

    response = tag(player, session_id, "ev_job_ad", "rf_made_up")

    assert response.status_code == 404


def test_tag_runs_out_of_points(player):
    session_id = collect_all(player)
    evidence = sorted(REAL_IDS)
    flags = ["rf_unrealistic_pay", "rf_urgency"]
    pairs = [(e, f) for f in flags for e in evidence][:15]
    for evidence_id, flag_id in pairs:
        assert tag(player, session_id, evidence_id, flag_id).status_code == 201

    response = tag(player, session_id, "ev_ssm_search", "rf_unregistered_company")

    assert response.status_code == 409


def test_report_scores_and_locks_session(player):
    session_id = collect_all(player)
    tag(player, session_id, "ev_ssm_search", "rf_unregistered_company")
    tag(player, session_id, "ev_bank_security_sms", "rf_asks_for_tac")
    tag(player, session_id, "ev_job_ad", "rf_bad_grammar")

    report = player.post(
        f"/sessions/{session_id}/report",
        json={"answers": {"q_aina_lie": "b", "q_danial_lie": "a"}},
    )

    assert report.status_code == 200
    body = report.json()
    assert body["flags_found"] == 1
    assert body["wrong_tags"] == 2
    assert body["questions_correct"] == 1
    assert body["score"] == 12

    assert player.get(f"/sessions/{session_id}/result").json() == body
    assert player.get(f"/sessions/{session_id}/board").json()["finished"] is True
    locked = tag(player, session_id, "ev_job_ad", "rf_unrealistic_pay")
    explore = player.post(f"/sessions/{session_id}/explore", json={"location": "desk"})
    again = player.post(f"/sessions/{session_id}/report", json={"answers": {}})
    assert locked.status_code == 409
    assert explore.status_code == 409
    assert again.status_code == 409


def test_report_needs_minimum_tags(player):
    session_id = collect_all(player)
    tag(player, session_id, "ev_job_ad", "rf_unrealistic_pay")
    tag(player, session_id, "ev_ssm_search", "rf_unregistered_company")

    response = player.post(f"/sessions/{session_id}/report", json={"answers": {}})

    assert response.status_code == 409
    assert "at least 3" in response.json()["detail"]
    assert player.get(f"/sessions/{session_id}/board").json()["finished"] is False


def test_report_rejects_unknown_option(player):
    session_id = collect_all(player)
    tag_minimum(player, session_id)

    response = player.post(
        f"/sessions/{session_id}/report", json={"answers": {"q_aina_lie": "z"}}
    )

    assert response.status_code == 422


def test_result_before_report(player):
    session_id = collect_all(player)

    response = player.get(f"/sessions/{session_id}/result")

    assert response.status_code == 404
