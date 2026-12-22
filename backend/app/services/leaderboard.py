from sqlalchemy import select
from sqlalchemy.dialects.postgresql import distinct_on
from sqlalchemy.orm import Session

from app.models import CaseReport, GameSession, User
from app.schemas.leaderboard import LeaderboardOut, LeaderboardRow
from app.services.board import rank

TOP = 20


def best_runs(db: Session, case_id: str) -> list[tuple[int, str, int, int]]:
    mistakes = CaseReport.wrong_tags + CaseReport.wrong_bags
    query = (
        select(User.id, User.username, CaseReport.score, mistakes)
        .ext(distinct_on(User.id))
        .join(GameSession, GameSession.player_id == User.id)
        .join(CaseReport, CaseReport.session_id == GameSession.id)
        .where(GameSession.case_id == case_id, User.on_leaderboard)
        .order_by(User.id, CaseReport.score.desc(), mistakes, CaseReport.submitted_at)
    )
    runs = [tuple(row) for row in db.execute(query)]
    return sorted(runs, key=lambda r: (-r[2], r[3], r[1]))


def leaderboard(db: Session, user: User, case_id: str) -> LeaderboardOut:
    rows = [
        LeaderboardRow(
            place=place,
            username=username,
            score=score,
            mistakes=mistakes,
            rank=rank(score, mistakes),
            you=user_id == user.id,
        )
        for place, (user_id, username, score, mistakes) in enumerate(
            best_runs(db, case_id), start=1
        )
    ]
    you = next((r for r in rows if r.you), None)
    return LeaderboardOut(rows=rows[:TOP], you=you, visible=user.on_leaderboard)


def set_visible(db: Session, user: User, visible: bool) -> None:
    user.on_leaderboard = visible
    db.commit()
