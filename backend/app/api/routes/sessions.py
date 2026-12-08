import uuid
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.core.db import get_db
from app.models import GameSession
from app.schemas.evidence import EvidenceOut
from app.schemas.game_session import ExploreRequest, SessionCreate, SessionOut
from app.services import game
from app.services.evidence import load_evidence

router = APIRouter()

DEFAULT_VARIANT = "A"

DbSession = Annotated[Session, Depends(get_db)]


def get_game(session_id: uuid.UUID, db: DbSession) -> GameSession:
    found = db.get(GameSession, session_id)
    if found is None:
        raise HTTPException(status_code=404, detail="Session not found")
    return found


CurrentGame = Annotated[GameSession, Depends(get_game)]


@router.post("/sessions", response_model=SessionOut, status_code=201)
def create_session(req: SessionCreate, db: DbSession):
    try:
        load_evidence(req.case_id)
    except FileNotFoundError:
        raise HTTPException(status_code=404, detail="Case not found") from None

    session = GameSession(case_id=req.case_id, variant=DEFAULT_VARIANT)
    db.add(session)
    db.commit()
    db.refresh(session)
    return session


@router.post("/sessions/{session_id}/explore", response_model=list[EvidenceOut])
def explore(req: ExploreRequest, current: CurrentGame, db: DbSession):
    return game.explore(db, current, req.location)


@router.get("/sessions/{session_id}/evidence", response_model=list[EvidenceOut])
def list_evidence(current: CurrentGame, db: DbSession):
    return game.collected_evidence(db, current)
