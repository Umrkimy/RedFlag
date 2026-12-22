import json

from sqlalchemy.orm import Session

from app.models import Debrief, GameSession, SourceChunk
from app.schemas.board import Citation, DebriefFlag, DebriefOut, ResultOut
from app.services import llm, rag
from app.services.answer_key import load_answer_key
from app.services.evidence import load_evidence

CHUNKS_PER_FLAG = 3
OWN_SOURCE_CHUNKS = 8
ADVICE_SOURCE = "S11"
ADVICE = (
    "If you or someone you know has paid a scammer, call the bank or the National "
    "Scam Response Centre at 997 straight away, make a police report within 24 "
    "hours, and keep the receipts and chats as evidence."
)
NO_SOURCE = "No checked source covers this flag yet."

SYSTEM_PROMPT = """You write the debrief for a scam awareness game for Malaysian \
university students who just investigated a job scam.

For each red flag you get: its label, whether the player found it, the evidence \
that proves it, and numbered source extracts.

Rules:
- Write 2 or 3 short sentences per flag, speaking to the player as "you".
- Say why it is a red flag in real life, using ONLY facts from that flag's source \
extracts. Do not add facts, numbers or laws that are not in the extracts.
- If the player missed the flag, point to the evidence they should have tagged.
- Cite the source ids you used, for example ["S20"]. Only cite ids given for that flag.
- If the extracts do not support the flag, set explanation to "" and citations to [].

Reply with JSON only: {"flags": [{"id": "...", "explanation": "...", \
"citations": ["S20"]}]}"""


def to_citation(chunk: SourceChunk) -> Citation:
    return Citation(
        id=chunk.source_id, title=chunk.title, publisher=chunk.publisher, url=chunk.url
    )


def build(db: Session, game: GameSession, result: ResultOut) -> DebriefOut:
    key = load_answer_key(game.case_id)
    titles = {e.id: e.title for e in load_evidence(game.case_id).items}
    labels = [f.search or f"{f.label} (job scam warning sign)" for f in key.flags]

    retrieved = {
        flag.id: rag.search(db, vector, OWN_SOURCE_CHUNKS, flag.sources)
        or rag.search(db, vector, CHUNKS_PER_FLAG)
        for flag, vector in zip(key.flags, llm.embed(labels), strict=True)
    }

    payload = [
        {
            "id": flag.id,
            "label": flag.label,
            "found": flag.found,
            "evidence": [titles[e] for e in flag.evidence],
            "sources": [
                {"id": c.source_id, "text": c.content} for c in retrieved[flag.id]
            ],
        }
        for flag in result.flags
    ]
    reply = llm.generate_json(SYSTEM_PROMPT, json.dumps(payload))
    written = {item.get("id"): item for item in reply.get("flags", [])}

    flags = []
    for flag in result.flags:
        chunks = {c.source_id: c for c in retrieved[flag.id]}
        item = written.get(flag.id, {})
        cited = [
            chunks[s] for s in dict.fromkeys(item.get("citations", [])) if s in chunks
        ]
        explanation = item.get("explanation", "") if cited else ""
        flags.append(
            DebriefFlag(
                id=flag.id,
                label=flag.label,
                found=flag.found,
                evidence=[titles[e] for e in flag.evidence],
                explanation=explanation or NO_SOURCE,
                citations=[to_citation(c) for c in cited] if explanation else [],
            )
        )

    advice_doc = next(d for d in rag.load_documents() if d.id == ADVICE_SOURCE)
    return DebriefOut(
        score=result.score,
        flags_found=result.flags_found,
        flags_total=result.flags_total,
        wrong_tags=result.wrong_tags,
        flags=flags,
        questions=result.questions,
        advice=ADVICE,
        advice_citations=[
            Citation(
                id=advice_doc.id,
                title=advice_doc.title,
                publisher=advice_doc.publisher,
                url=advice_doc.url,
            )
        ],
    )


def get_or_build(db: Session, game: GameSession, result: ResultOut) -> DebriefOut:
    saved = db.get(Debrief, game.id)
    if saved is not None:
        return DebriefOut.model_validate(saved.content)

    debrief = build(db, game, result)
    db.add(Debrief(session_id=game.id, content=debrief.model_dump()))
    db.commit()
    return debrief
