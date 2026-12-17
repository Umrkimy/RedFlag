from app.core.db import SessionLocal
from app.services import rag


def main() -> None:
    docs = rag.load_documents()
    with SessionLocal() as db:
        count = rag.ingest(db, docs)
    print(f"Ingested {count} chunks from {len(docs)} sources")


if __name__ == "__main__":
    main()
