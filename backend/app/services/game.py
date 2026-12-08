import uuid

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models import CollectedEvidence, GameSession
from app.schemas.evidence import Evidence
from app.services.evidence import load_evidence


def collected_ids(db: Session, session_id: uuid.UUID) -> set[str]:
    query = select(CollectedEvidence.evidence_id).where(
        CollectedEvidence.session_id == session_id
    )
    return set(db.scalars(query))


def explore(db: Session, game: GameSession, location: str) -> list[Evidence]:
    found = [e for e in load_evidence(game.case_id).items if e.location == location]
    already = collected_ids(db, game.id)

    for item in found:
        if item.id not in already:
            db.add(CollectedEvidence(session_id=game.id, evidence_id=item.id))
    db.commit()

    return found


def collected_evidence(db: Session, game: GameSession) -> list[Evidence]:
    ids = collected_ids(db, game.id)
    return [e for e in load_evidence(game.case_id).items if e.id in ids]
