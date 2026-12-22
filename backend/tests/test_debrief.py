import json
import random

import pytest
from sqlalchemy import delete, select

from app.core.db import SessionLocal
from app.models import SourceChunk
from app.services import debrief, llm, rag
from app.services.answer_key import load_answer_key
from app.services.rag import SourceDoc
from tests.conftest import tag_minimum

DIM = 1536


def fake_vector(text: str) -> list[float]:
    rng = random.Random(text)
    return [rng.uniform(-1, 1) for _ in range(DIM)]


def fake_embed(texts):
    return [fake_vector(t) for t in texts]


class FakeWriter:
    def __init__(self):
        self.calls = 0

    def __call__(self, system_prompt, message):
        self.calls += 1
        self.last = message
        flags = json.loads(message)
        return {
            "flags": [
                {
                    "id": f["id"],
                    "explanation": f"Explained {f['id']}.",
                    "citations": [f["sources"][0]["id"], "S99"],
                }
                for f in flags
            ]
        }


@pytest.fixture
def writer(migrated_db, monkeypatch):
    columns = [c.name for c in SourceChunk.__table__.columns if c.name != "id"]
    with SessionLocal() as db:
        saved = [
            {name: getattr(chunk, name) for name in columns}
            for chunk in db.scalars(select(SourceChunk))
        ]
    monkeypatch.setattr(llm, "embed", fake_embed)
    fake = FakeWriter()
    monkeypatch.setattr(llm, "generate_json", fake)
    with SessionLocal() as db:
        rag.ingest(db, rag.load_documents())
    yield fake
    with SessionLocal() as db:
        db.execute(delete(SourceChunk))
        db.add_all(SourceChunk(**row) for row in saved)
        db.commit()


def submitted_session(client):
    session_id = client.post("/sessions", json={"case_id": "case1"}).json()["id"]
    tag_minimum(client, session_id)
    client.post(f"/sessions/{session_id}/report", json={"answers": {}})
    return session_id


def test_source_documents_parse():
    docs = rag.load_documents()

    assert len(docs) >= 8
    for doc in docs:
        assert doc.id.startswith("S")
        assert doc.chunks


def test_answer_key_sources_have_documents():
    docs = {d.id for d in rag.load_documents()}

    for flag in load_answer_key("case1").flags:
        assert set(flag.sources) <= docs, flag.id


def test_search_returns_nearest_chunk(migrated_db, monkeypatch):
    monkeypatch.setattr(llm, "embed", fake_embed)
    doc = SourceDoc(
        id="T01", title="t", publisher="p", url="u", chunks=["alpha", "beta"]
    )
    with SessionLocal() as db:
        rag.ingest(db, [doc])
        found = rag.search(db, fake_vector("beta"), limit=1)
        db.query(SourceChunk).filter(SourceChunk.source_id == "T01").delete()
        db.commit()

    assert found[0].content == "beta"


def test_search_can_stay_inside_mapped_sources(migrated_db, monkeypatch):
    monkeypatch.setattr(llm, "embed", fake_embed)
    docs = [
        SourceDoc(id="T02", title="t", publisher="p", url="u", chunks=["beta"]),
        SourceDoc(id="T03", title="t", publisher="p", url="u", chunks=["gamma"]),
    ]
    with SessionLocal() as db:
        rag.ingest(db, docs)
        found = rag.search(db, fake_vector("beta"), limit=3, source_ids=["T03"])
        db.query(SourceChunk).filter(SourceChunk.source_id.in_(["T02", "T03"])).delete()
        db.commit()

    assert {c.source_id for c in found} == {"T03"}


def test_debrief_before_report(player, writer):
    session_id = player.post("/sessions", json={"case_id": "case1"}).json()["id"]

    response = player.get(f"/sessions/{session_id}/debrief")

    assert response.status_code == 404


def test_debrief_only_cites_retrieved_sources(player, writer):
    session_id = submitted_session(player)

    response = player.get(f"/sessions/{session_id}/debrief")

    assert response.status_code == 200
    body = response.json()
    assert len(body["flags"]) == 10
    ssm = next(f for f in body["flags"] if f["id"] == "rf_unregistered_company")
    assert ssm["found"] is True
    assert ssm["evidence"] == ["SSM company search result"]
    for flag in body["flags"]:
        cited = [c["id"] for c in flag["citations"]]
        assert "S99" not in cited
        assert len(cited) == 1
    assert body["advice_citations"][0]["id"] == "S11"


def test_debrief_is_generated_once(player, writer):
    session_id = submitted_session(player)

    first = player.get(f"/sessions/{session_id}/debrief").json()
    second = player.get(f"/sessions/{session_id}/debrief").json()

    assert first == second
    assert writer.calls == 1


def test_uncited_explanation_is_dropped(player, writer, monkeypatch):
    monkeypatch.setattr(
        llm,
        "generate_json",
        lambda s, m: {"flags": [{"id": "rf_upfront_fee", "explanation": "x"}]},
    )
    session_id = submitted_session(player)

    body = player.get(f"/sessions/{session_id}/debrief").json()

    fee = next(f for f in body["flags"] if f["id"] == "rf_upfront_fee")
    assert fee["explanation"] == debrief.NO_SOURCE
    assert fee["citations"] == []


def test_flag_gets_every_chunk_of_its_own_sources(player, writer):
    session_id = submitted_session(player)

    player.get(f"/sessions/{session_id}/debrief")

    sent = {f["id"]: f for f in json.loads(writer.last)}
    s20 = next(d for d in rag.load_documents() if d.id == "S20")
    fee = sorted(c["text"] for c in sent["rf_upfront_fee"]["sources"])
    assert fee == sorted(s20.chunks)
