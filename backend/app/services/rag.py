from pathlib import Path

import yaml
from pydantic import BaseModel
from sqlalchemy import delete, select
from sqlalchemy.orm import Session

from app.models import SourceChunk
from app.services import llm

SOURCES_DIR = Path(__file__).parent.parent.parent / "rag" / "sources"


class SourceDoc(BaseModel):
    id: str
    title: str
    publisher: str
    url: str
    chunks: list[str]


def load_documents() -> list[SourceDoc]:
    docs = []
    for path in sorted(SOURCES_DIR.glob("*.md")):
        _, header, body = path.read_text(encoding="utf-8").split("---", 2)
        meta = yaml.safe_load(header)
        chunks = [p.strip() for p in body.split("\n\n") if p.strip()]
        docs.append(SourceDoc(**meta, chunks=chunks))
    return docs


def ingest(db: Session, docs: list[SourceDoc]) -> int:
    texts = [chunk for doc in docs for chunk in doc.chunks]
    vectors = iter(llm.embed(texts))

    db.execute(
        delete(SourceChunk).where(SourceChunk.source_id.in_([d.id for d in docs]))
    )
    for doc in docs:
        for chunk in doc.chunks:
            db.add(
                SourceChunk(
                    source_id=doc.id,
                    title=doc.title,
                    publisher=doc.publisher,
                    url=doc.url,
                    content=chunk,
                    embedding=next(vectors),
                )
            )
    db.commit()
    return len(texts)


def search(
    db: Session,
    vector: list[float],
    limit: int = 3,
    source_ids: list[str] | None = None,
) -> list[SourceChunk]:
    query = select(SourceChunk)
    if source_ids:
        query = query.where(SourceChunk.source_id.in_(source_ids))
    query = query.order_by(SourceChunk.embedding.cosine_distance(vector)).limit(limit)
    return list(db.scalars(query))
