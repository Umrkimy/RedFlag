import uuid
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Path

from app.api.deps import CurrentUser, DbSession
from app.models import GameSession
from app.schemas.board import (
    BoardOut,
    DebriefOut,
    ReportRequest,
    ResultOut,
    TagRequest,
)
from app.schemas.chat import (
    SAFE_ID,
    ChatMessage,
    ChatRequest,
    ChatResponse,
    MessagesLeftOut,
    PresentRequest,
)
from app.schemas.evidence import EvidenceOut
from app.schemas.game_session import (
    CollectOut,
    CollectRequest,
    ExploreRequest,
    SearchRequest,
    SessionCreate,
    SessionOut,
)
from app.services import assessment, board, debrief, game
from app.services.evidence import load_evidence

router = APIRouter()

DEFAULT_VARIANT = "A"
CHAT_LIMIT = "You have used all your interview questions for now. Use what you know to finish the case."


def get_game(session_id: uuid.UUID, user: CurrentUser, db: DbSession) -> GameSession:
    found = db.get(GameSession, session_id)
    if found is None or found.player_id != user.id:
        raise HTTPException(status_code=404, detail="Session not found")
    return found


CurrentGame = Annotated[GameSession, Depends(get_game)]


def get_active_game(current: CurrentGame) -> GameSession:
    if current.finished_at is not None:
        raise HTTPException(status_code=409, detail="Case already submitted")
    return current


ActiveGame = Annotated[GameSession, Depends(get_active_game)]


@router.post(
    "/sessions",
    response_model=SessionOut,
    status_code=201,
    tags=["Case"],
    summary="Start a case",
    description="Creates a new playthrough of a case for the player. 403 without consent or the pre-test.",
)
def create_session(req: SessionCreate, user: CurrentUser, db: DbSession):
    if not user.consented:
        raise HTTPException(status_code=403, detail="Consent required")
    if assessment.get_result(db, user, assessment.PRE) is None:
        raise HTTPException(status_code=403, detail="Pre-test required")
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


@router.post(
    "/sessions/{session_id}/explore",
    response_model=list[EvidenceOut],
    tags=["Evidence"],
    summary="Open a place or app",
    description="Shows what is inside a location or app (phone apps, laptop, papers). Some need a code found in other evidence; 403 if the code is wrong.",
)
def explore(req: ExploreRequest, current: ActiveGame, db: DbSession):
    try:
        return game.explore(db, current, req.location, req.spot, req.code)
    except game.LockedError:
        raise HTTPException(status_code=403, detail="Locked") from None


@router.post(
    "/sessions/{session_id}/collect",
    response_model=CollectOut,
    tags=["Evidence"],
    summary="Bag an item as evidence",
    description="Adds an item to the evidence tray. Bagging something that isn't evidence costs 1 investigation point.",
)
def collect(req: CollectRequest, current: ActiveGame, db: DbSession):
    try:
        correct = game.collect(db, current, req.evidence_id)
    except game.UnknownEvidenceError:
        raise HTTPException(status_code=404, detail="Evidence not found") from None
    except game.NotFoundYetError:
        raise HTTPException(status_code=403, detail="Not found yet") from None
    points_left = board.board(db, current).points_left
    return CollectOut(correct=correct, points_left=points_left)


@router.post(
    "/sessions/{session_id}/search",
    response_model=list[EvidenceOut],
    tags=["Evidence"],
    summary="Search on the laptop",
    description="Searches the company registry in the laptop browser. The right search reveals the company check.",
)
def search(req: SearchRequest, current: ActiveGame, db: DbSession):
    try:
        return game.search(db, current, req.query)
    except game.LockedError:
        raise HTTPException(status_code=403, detail="Locked") from None


@router.get(
    "/sessions/{session_id}/evidence",
    response_model=list[EvidenceOut],
    tags=["Evidence"],
    summary="List bagged evidence",
    description="Everything the player has bagged in this case.",
)
def list_evidence(current: CurrentGame, db: DbSession):
    return game.collected_evidence(db, current)


@router.post(
    "/sessions/{session_id}/chat",
    response_model=ChatResponse,
    tags=["Interview"],
    summary="Ask a character a question",
    description="Sends a question to Aina, Danial or Mira. The AI answers in character, limited by their truth sheet. 429 when out of questions.",
)
def chat(req: ChatRequest, current: ActiveGame, db: DbSession):
    try:
        reply = game.talk(db, current, req.character_id, req.message)
    except FileNotFoundError:
        raise HTTPException(status_code=404, detail="Character not found") from None
    except game.ChatLimitError:
        raise HTTPException(status_code=429, detail=CHAT_LIMIT) from None
    return ChatResponse(reply=reply, messages_left=game.messages_left(db, current))


@router.post(
    "/sessions/{session_id}/present",
    response_model=ChatResponse,
    tags=["Interview"],
    summary="Show evidence to a character",
    description="Shows a bagged item to a character. The right evidence can make them admit a lie. Counts as a question.",
)
def present(req: PresentRequest, current: ActiveGame, db: DbSession):
    try:
        reply, breakthrough = game.present(
            db, current, req.character_id, req.evidence_id
        )
    except FileNotFoundError:
        raise HTTPException(status_code=404, detail="Character not found") from None
    except game.EvidenceNotCollectedError:
        raise HTTPException(status_code=403, detail="Evidence not collected") from None
    except game.ChatLimitError:
        raise HTTPException(status_code=429, detail=CHAT_LIMIT) from None
    return ChatResponse(
        reply=reply,
        breakthrough=breakthrough,
        messages_left=game.messages_left(db, current),
    )


@router.get(
    "/sessions/{session_id}/chat/{character_id}",
    response_model=list[ChatMessage],
    tags=["Interview"],
    summary="Interview history",
    description="The full conversation with one character in this case.",
)
def chat_history(
    character_id: Annotated[str, Path(pattern=SAFE_ID)],
    current: CurrentGame,
    db: DbSession,
):
    return game.history(db, current.id, character_id)


@router.get(
    "/sessions/{session_id}/messages-left",
    response_model=MessagesLeftOut,
    tags=["Interview"],
    summary="Questions left",
    description="How many interview questions the player has left (per case and per 24 hours).",
)
def messages_left(current: CurrentGame, db: DbSession):
    return MessagesLeftOut(messages_left=game.messages_left(db, current))


@router.get(
    "/sessions/{session_id}/board",
    response_model=BoardOut,
    tags=["Board and report"],
    summary="Get the evidence board",
    description="Investigation points left, red flag options, current tags, report questions and the timeline events. No answers are sent.",
)
def get_board(current: CurrentGame, db: DbSession):
    return board.board(db, current)


@router.post(
    "/sessions/{session_id}/tags",
    response_model=BoardOut,
    status_code=201,
    tags=["Board and report"],
    summary="Tag a red flag on evidence",
    description="Costs 1 investigation point. 403 if the evidence isn't bagged, 404 unknown flag, 409 no points left.",
)
def add_tag(req: TagRequest, current: ActiveGame, db: DbSession):
    try:
        board.add_tag(db, current, req.evidence_id, req.flag_id)
    except board.UnknownFlagError:
        raise HTTPException(status_code=404, detail="Flag not found") from None
    except game.EvidenceNotCollectedError:
        raise HTTPException(status_code=403, detail="Evidence not collected") from None
    except board.NoPointsLeftError:
        raise HTTPException(
            status_code=409, detail="No investigation points left"
        ) from None
    return board.board(db, current)


@router.delete(
    "/sessions/{session_id}/tags/{evidence_id}/{flag_id}",
    response_model=BoardOut,
    tags=["Board and report"],
    summary="Remove a tag",
    description="Removes a tag and gives its point back.",
)
def remove_tag(
    evidence_id: Annotated[str, Path(pattern=SAFE_ID)],
    flag_id: Annotated[str, Path(pattern=SAFE_ID)],
    current: ActiveGame,
    db: DbSession,
):
    board.remove_tag(db, current, evidence_id, flag_id)
    return board.board(db, current)


@router.post(
    "/sessions/{session_id}/report",
    response_model=ResultOut,
    tags=["Board and report"],
    summary="Submit the case report",
    description="Scores the case in code against the answer key and locks the session. 409 if fewer than 3 red flags are tagged.",
)
def submit_report(req: ReportRequest, current: ActiveGame, db: DbSession):
    try:
        return board.submit_report(db, current, req.answers, req.timeline, req.pins)
    except board.InvalidAnswerError as e:
        raise HTTPException(status_code=422, detail=f"Invalid answer: {e}") from None
    except board.NotEnoughTagsError:
        raise HTTPException(
            status_code=409,
            detail=f"Tag at least {board.MIN_TAGS} red flags on the Evidence board first",
        ) from None


@router.get(
    "/sessions/{session_id}/result",
    response_model=ResultOut,
    tags=["Board and report"],
    summary="Get the case result",
    description="Score, rank, flags found, wrong tags and bags, timeline and pins. 404 until the report is submitted.",
)
def get_result(current: CurrentGame, db: DbSession):
    found = board.result(db, current)
    if found is None:
        raise HTTPException(status_code=404, detail="Report not submitted")
    return found


@router.get(
    "/sessions/{session_id}/debrief",
    response_model=DebriefOut,
    tags=["Debrief"],
    summary="Get the cited debrief",
    description="Explains each red flag using official sources found with RAG. Every citation is checked in code. Cached after the first call.",
)
def get_debrief(current: CurrentGame, db: DbSession):
    found = board.result(db, current)
    if found is None:
        raise HTTPException(status_code=404, detail="Report not submitted")
    return debrief.get_or_build(db, current, found)
