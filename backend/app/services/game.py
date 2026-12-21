import hmac
import uuid

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models import CollectedEvidence, GameSession, Message, PresentedEvidence
from app.schemas.chat import ChatMessage
from app.schemas.evidence import Evidence
from app.services.evidence import load_evidence
from app.services.llm import generate_reply
from app.services.prompt import build_system_prompt
from app.services.truth_sheet import load_truth_sheet

HISTORY_LIMIT = 20


class EvidenceNotCollectedError(Exception):
    pass


class LockedError(Exception):
    pass


def collected_ids(db: Session, session_id: uuid.UUID) -> set[str]:
    query = select(CollectedEvidence.evidence_id).where(
        CollectedEvidence.session_id == session_id
    )
    return set(db.scalars(query))


def explore(
    db: Session,
    game: GameSession,
    location: str,
    spot: str | None = None,
    code: str | None = None,
) -> list[Evidence]:
    catalogue = load_evidence(game.case_id)
    lock = catalogue.locks.get(location)
    if lock and not hmac.compare_digest((code or "").encode(), lock.encode()):
        raise LockedError(location)

    found = [
        e
        for e in catalogue.items
        if e.location == location and (spot is None or e.spot == spot)
    ]
    already = collected_ids(db, game.id)

    for item in found:
        if item.id not in already:
            db.add(CollectedEvidence(session_id=game.id, evidence_id=item.id))
    db.commit()

    return found


def collected_evidence(db: Session, game: GameSession) -> list[Evidence]:
    ids = collected_ids(db, game.id)
    return [e for e in load_evidence(game.case_id).items if e.id in ids]


def shown_ids(db: Session, session_id: uuid.UUID, character_id: str) -> list[str]:
    query = select(PresentedEvidence.evidence_id).where(
        PresentedEvidence.session_id == session_id,
        PresentedEvidence.character_id == character_id,
    )
    return list(db.scalars(query))


def history(
    db: Session, session_id: uuid.UUID, character_id: str, limit: int | None = None
) -> list[ChatMessage]:
    query = (
        select(Message)
        .where(Message.session_id == session_id, Message.character_id == character_id)
        .order_by(Message.id.desc())
        .limit(limit)
    )
    rows = list(db.scalars(query))
    rows.reverse()
    return [ChatMessage.model_validate(row) for row in rows]


def talk(db: Session, game: GameSession, character_id: str, message: str) -> str:
    sheet = load_truth_sheet(game.case_id, character_id)
    prompt = build_system_prompt(sheet, shown_ids(db, game.id, character_id))
    past = history(db, game.id, character_id, HISTORY_LIMIT)

    reply = generate_reply(prompt, past, message)

    db.add(
        Message(
            session_id=game.id, character_id=character_id, role="user", content=message
        )
    )
    db.add(
        Message(
            session_id=game.id,
            character_id=character_id,
            role="assistant",
            content=reply,
        )
    )
    db.commit()
    return reply


def present(
    db: Session, game: GameSession, character_id: str, evidence_id: str
) -> tuple[str, bool]:
    sheet = load_truth_sheet(game.case_id, character_id)
    if evidence_id not in collected_ids(db, game.id):
        raise EvidenceNotCollectedError(evidence_id)

    breakthrough = False
    if evidence_id not in shown_ids(db, game.id, character_id):
        triggers = {lie.exposed_by for lie in sheet.lies}
        triggers |= {secret.unlock_by for secret in sheet.hides}
        breakthrough = evidence_id in triggers
        db.add(
            PresentedEvidence(
                session_id=game.id, character_id=character_id, evidence_id=evidence_id
            )
        )
        db.commit()

    catalogue = {e.id: e for e in load_evidence(game.case_id).items}
    title = catalogue[evidence_id].title
    reply = talk(db, game, character_id, f"[I show you the evidence: {title}]")
    return reply, breakthrough
