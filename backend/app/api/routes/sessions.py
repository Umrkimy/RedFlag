from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.core.db import get_db
from app.models import GameSession
from app.schemas.game_session import SessionCreate, SessionOut
from app.services.evidence import load_evidence

router = APIRouter()

DEFAULT_VARIANT = "A"


@router.post("/sessions", response_model=SessionOut, status_code=201)
def create_session(req: SessionCreate, db: Annotated[Session, Depends(get_db)]):
    try:
        load_evidence(req.case_id)
    except FileNotFoundError:
        raise HTTPException(status_code=404, detail="Case not found") from None

    session = GameSession(case_id=req.case_id, variant=DEFAULT_VARIANT)
    db.add(session)
    db.commit()
    db.refresh(session)
    return session
