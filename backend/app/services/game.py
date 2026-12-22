import hmac
import re
import uuid
from datetime import timedelta

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.core.config import settings
from app.models import (
    CollectedEvidence,
    GameSession,
    Message,
    PresentedEvidence,
    Unlock,
    User,
)
from app.schemas.chat import ChatMessage
from app.schemas.evidence import SPOTS, Evidence
from app.services.answer_key import load_answer_key
from app.services.evidence import load_evidence
from app.services.llm import generate_reply
from app.services.prompt import build_system_prompt
from app.services.truth_sheet import load_truth_sheet


class EvidenceNotCollectedError(Exception):
    pass


class LockedError(Exception):
    pass


class UnknownEvidenceError(Exception):
    pass


class NotFoundYetError(Exception):
    pass


class ChatLimitError(Exception):
    pass


def collected_ids(db: Session, session_id: uuid.UUID) -> set[str]:
    query = select(CollectedEvidence.evidence_id).where(
        CollectedEvidence.session_id == session_id
    )
    return set(db.scalars(query))


def unlocked(db: Session, session_id: uuid.UUID) -> set[str]:
    return set(db.scalars(select(Unlock.key).where(Unlock.session_id == session_id)))


def presented_ids(db: Session, session_id: uuid.UUID) -> set[str]:
    query = select(PresentedEvidence.evidence_id).where(
        PresentedEvidence.session_id == session_id
    )
    return set(db.scalars(query))


def _unlock(db: Session, game: GameSession, keys: set[str], key: str) -> None:
    if key not in keys:
        db.add(Unlock(session_id=game.id, key=key))
        keys.add(key)


def _visible(item: Evidence, keys: set[str], presented: set[str]) -> bool:
    if item.search and f"search:{item.id}" not in keys:
        return False
    return not item.reveal_after or item.reveal_after in presented


def explore(
    db: Session,
    game: GameSession,
    location: str,
    spot: str | None = None,
    code: str | None = None,
) -> list[Evidence]:
    catalogue = load_evidence(game.case_id)
    keys = unlocked(db, game.id)

    def opened(place: str) -> bool:
        lock = catalogue.locks.get(place)
        if not lock or f"lock:{place}" in keys:
            return True
        if code and hmac.compare_digest(code.encode(), lock.encode()):
            _unlock(db, game, keys, f"lock:{place}")
            return True
        return False

    if not opened(location) or (spot and not opened(spot)):
        db.commit()
        raise LockedError(spot or location)

    places = [spot] if spot else [s for s in sorted(SPOTS[location]) if opened(s)]
    for place in places:
        _unlock(db, game, keys, f"spot:{place}")
    db.commit()

    presented = presented_ids(db, game.id)
    return [
        e
        for e in catalogue.items
        if e.location == location and e.spot in places and _visible(e, keys, presented)
    ]


def collect(db: Session, game: GameSession, evidence_id: str) -> bool:
    catalogue = load_evidence(game.case_id)
    item = catalogue.find(evidence_id)
    if item is None:
        raise UnknownEvidenceError(evidence_id)
    keys = unlocked(db, game.id)
    if f"spot:{item.spot}" not in keys or not _visible(
        item, keys, presented_ids(db, game.id)
    ):
        raise NotFoundYetError(evidence_id)

    if item.decoy:
        if f"misbag:{item.id}" not in keys:
            _unlock(db, game, keys, f"misbag:{item.id}")
            if game.points_used < load_answer_key(game.case_id).points:
                game.points_used += 1
        db.commit()
        return False

    if item.id not in collected_ids(db, game.id):
        db.add(CollectedEvidence(session_id=game.id, evidence_id=item.id))
        db.commit()
    return True


def _normal(text: str) -> str:
    return re.sub(r"[^a-z0-9]+", " ", text.lower()).strip()


def search(db: Session, game: GameSession, query: str) -> list[Evidence]:
    keys = unlocked(db, game.id)
    if "spot:browser" not in keys:
        raise LockedError("browser")
    wanted = _normal(query)
    hits = [
        e
        for e in load_evidence(game.case_id).items
        if e.search and wanted in {_normal(term) for term in e.search}
    ]
    for item in hits:
        _unlock(db, game, keys, f"search:{item.id}")
    db.commit()
    return hits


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


def _questions_asked(db: Session, *where) -> int:
    query = select(func.count()).select_from(Message).where(Message.role == "user")
    return db.scalar(query.where(*where)) or 0


def messages_left(db: Session, game: GameSession) -> int:
    in_session = _questions_asked(db, Message.session_id == game.id)
    today = _questions_asked(
        db,
        Message.session_id.in_(
            select(GameSession.id).where(GameSession.player_id == game.player_id)
        ),
        Message.created_at > func.now() - timedelta(days=1),
    )
    public = db.scalar(select(User.self_registered).where(User.id == game.player_id))
    daily = settings.public_daily_messages if public else settings.daily_messages
    return max(0, min(settings.session_messages - in_session, daily - today))


def check_chat_limit(db: Session, game: GameSession) -> None:
    if messages_left(db, game) <= 0:
        raise ChatLimitError


def talk(db: Session, game: GameSession, character_id: str, message: str) -> str:
    sheet = load_truth_sheet(game.case_id, character_id)
    check_chat_limit(db, game)
    prompt = build_system_prompt(sheet, shown_ids(db, game.id, character_id))
    past = history(db, game.id, character_id, settings.chat_history)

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
    check_chat_limit(db, game)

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
