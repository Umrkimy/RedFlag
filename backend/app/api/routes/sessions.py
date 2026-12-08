import uuid
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Path

from app.api.deps import CurrentUser, DbSession
from app.models import GameSession
from app.schemas.chat import (
    SAFE_ID,
    ChatMessage,
    ChatRequest,
    ChatResponse,
    PresentRequest,
)
from app.schemas.evidence import EvidenceOut
from app.schemas.game_session import ExploreRequest, SessionCreate, SessionOut
from app.services import game
from app.services.evidence import load_evidence

router = APIRouter()

DEFAULT_VARIANT = "A"


def get_game(session_id: uuid.UUID, user: CurrentUser, db: DbSession) -> GameSession:
    found = db.get(GameSession, session_id)
    if found is None or found.player_id != user.id:
        raise HTTPException(status_code=404, detail="Session not found")
    return found


CurrentGame = Annotated[GameSession, Depends(get_game)]


@router.post("/sessions", response_model=SessionOut, status_code=201)
def create_session(req: SessionCreate, user: CurrentUser, db: DbSession):
    if not user.consented:
        raise HTTPException(status_code=403, detail="Consent required")
    try:
        load_evidence(req.case_id)
    except FileNotFoundError:
        raise HTTPException(status_code=404, detail="Case not found") from None

    session = GameSession(
        player_id=user.id, case_id=req.case_id, variant=DEFAULT_VARIANT
    )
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


@router.post("/sessions/{session_id}/chat", response_model=ChatResponse)
def chat(req: ChatRequest, current: CurrentGame, db: DbSession):
    try:
        reply = game.talk(db, current, req.character_id, req.message)
    except FileNotFoundError:
        raise HTTPException(status_code=404, detail="Character not found") from None
    return ChatResponse(reply=reply)


@router.post("/sessions/{session_id}/present", response_model=ChatResponse)
def present(req: PresentRequest, current: CurrentGame, db: DbSession):
    try:
        reply = game.present(db, current, req.character_id, req.evidence_id)
    except FileNotFoundError:
        raise HTTPException(status_code=404, detail="Character not found") from None
    except game.EvidenceNotCollectedError:
        raise HTTPException(status_code=403, detail="Evidence not collected") from None
    return ChatResponse(reply=reply)


@router.get(
    "/sessions/{session_id}/chat/{character_id}", response_model=list[ChatMessage]
)
def chat_history(
    character_id: Annotated[str, Path(pattern=SAFE_ID)],
    current: CurrentGame,
    db: DbSession,
):
    return game.history(db, current.id, character_id)
