import os

from openai import OpenAIError
from sqlalchemy import func, select

from app.core.db import SessionLocal
from app.models import SourceChunk, User
from app.services import rag
from app.services.auth import create_user, password_hash


def seed_sources(db) -> None:
    if db.scalar(select(func.count()).select_from(SourceChunk)):
        print("Sources already ingested")
        return
    try:
        docs = rag.load_documents()
        count = rag.ingest(db, docs)
        print(f"Ingested {count} chunks from {len(docs)} sources")
    except OpenAIError as e:
        db.rollback()
        print(f"Skipped source ingest: {e}")


def seed_demo_user(db) -> None:
    username = os.getenv("DEMO_USERNAME")
    password = os.getenv("DEMO_PASSWORD")
    if not username or not password:
        return
    user = db.scalar(select(User).where(User.username == username))
    if user:
        if not password_hash.verify(password, user.password_hash):
            user.password_hash = password_hash.hash(password)
            db.commit()
            print(f"Updated demo user {username} password")
        return
    create_user(db, username, password)
    print(f"Created demo user {username}")


def main() -> None:
    with SessionLocal() as db:
        seed_sources(db)
        seed_demo_user(db)


if __name__ == "__main__":
    main()
