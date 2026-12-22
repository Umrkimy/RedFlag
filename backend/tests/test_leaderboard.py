from tests.conftest import make_player, tag_minimum


def finish(client, answers=None):
    session_id = client.post("/sessions", json={"case_id": "case1"}).json()["id"]
    tag_minimum(client, session_id)
    client.post(f"/sessions/{session_id}/report", json={"answers": answers or {}})


def me(client):
    return client.get("/auth/me").json()["username"]


def test_leaderboard_shows_best_run_and_you(migrated_db):
    player = make_player()
    finish(player)
    finish(player, {"q_paid_recruiter": "friend"})

    body = player.get("/leaderboard").json()

    assert body["you"]["username"] == me(player)
    assert body["you"]["score"] == 12
    assert body["you"]["mistakes"] == 2
    assert [r["place"] for r in body["rows"]] == list(range(1, len(body["rows"]) + 1))
    assert body["visible"] is True


def test_leaderboard_opt_out(migrated_db):
    player = make_player()
    finish(player)

    hidden = player.put("/leaderboard/visibility", json={"visible": False}).json()

    assert hidden["visible"] is False
    assert hidden["you"] is None
    assert me(player) not in [r["username"] for r in hidden["rows"]]


def test_leaderboard_needs_login(migrated_db):
    from fastapi.testclient import TestClient

    from app.main import app

    assert TestClient(app).get("/leaderboard").status_code == 401
