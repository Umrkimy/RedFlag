from typing import Annotated

from fastapi import APIRouter, Query

from app.api.deps import CurrentUser, DbSession
from app.schemas.chat import SAFE_ID
from app.schemas.leaderboard import LeaderboardOut, VisibilityRequest
from app.services import leaderboard

router = APIRouter(prefix="/leaderboard")


@router.get(
    "",
    response_model=LeaderboardOut,
    tags=["Leaderboard"],
    summary="Get the leaderboard",
    description="Best run per player: top 20 plus your own place. Usernames only.",
)
def get_leaderboard(
    user: CurrentUser,
    db: DbSession,
    case_id: Annotated[str, Query(pattern=SAFE_ID)] = "case1",
):
    return leaderboard.leaderboard(db, user, case_id)


@router.put(
    "/visibility",
    response_model=LeaderboardOut,
    tags=["Leaderboard"],
    summary="Show or hide me on the leaderboard",
    description="Lets a player opt out of the public ranking.",
)
def set_visibility(req: VisibilityRequest, user: CurrentUser, db: DbSession):
    leaderboard.set_visible(db, user, req.visible)
    return leaderboard.leaderboard(db, user, "case1")
