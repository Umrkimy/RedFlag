import random

from sqlalchemy import delete, func, select
from sqlalchemy.orm import Session

from app.models import CaseReport, GameSession, Tag, Unlock
from app.schemas.answer_key import AnswerKey
from app.schemas.board import (
    BoardOut,
    FlagOption,
    FlagResult,
    Pin,
    QuestionOut,
    QuestionResult,
    ResultOut,
    TagOut,
)
from app.services.answer_key import load_answer_key
from app.services.game import EvidenceNotCollectedError, collected_ids

FLAG_POINTS = 60
QUESTION_POINTS = 40
WRONG_TAG_PENALTY = 2
MIN_TAGS = 3
RANKS = ["Rookie", "Investigator", "Detective", "Senior Detective"]
RANK_CUTS = (40, 65, 85)
RANK_MISTAKES = 5


class UnknownFlagError(Exception):
    pass


class NoPointsLeftError(Exception):
    pass


class InvalidAnswerError(Exception):
    pass


class NotEnoughTagsError(Exception):
    pass


def tags(db: Session, game: GameSession) -> list[Tag]:
    query = select(Tag).where(Tag.session_id == game.id).order_by(Tag.tagged_at)
    return list(db.scalars(query))


def add_tag(db: Session, game: GameSession, evidence_id: str, flag_id: str) -> None:
    key = load_answer_key(game.case_id)
    if flag_id not in key.flag_ids():
        raise UnknownFlagError(flag_id)
    if evidence_id not in collected_ids(db, game.id):
        raise EvidenceNotCollectedError(evidence_id)
    if db.get(Tag, (game.id, evidence_id, flag_id)):
        return
    if game.points_used >= key.points:
        raise NoPointsLeftError()

    db.add(Tag(session_id=game.id, evidence_id=evidence_id, flag_id=flag_id))
    game.points_used += 1
    db.commit()


def remove_tag(db: Session, game: GameSession, evidence_id: str, flag_id: str) -> None:
    removed = db.execute(
        delete(Tag).where(
            Tag.session_id == game.id,
            Tag.evidence_id == evidence_id,
            Tag.flag_id == flag_id,
        )
    )
    if removed.rowcount:
        game.points_used -= 1
    db.commit()


def board(db: Session, game: GameSession) -> BoardOut:
    key = load_answer_key(game.case_id)
    options = [FlagOption(id=f.id, label=f.label) for f in key.flags + key.decoy_flags]
    return BoardOut(
        points_left=key.points - game.points_used,
        total_points=key.points,
        finished=game.finished_at is not None,
        min_tags=MIN_TAGS,
        flags=sorted(options, key=lambda f: f.label),
        tags=[TagOut.model_validate(t) for t in tags(db, game)],
        questions=[QuestionOut.model_validate(q.model_dump()) for q in key.questions],
        timeline=random.Random(str(game.id)).sample(key.timeline, len(key.timeline)),
    )


def score(
    key: AnswerKey, tagged: list[tuple[str, str]], answers: dict[str, str]
) -> ResultOut:
    proving = {f.id: set(f.evidence) for f in key.flags}
    correct_tags = {(e, f) for e, f in tagged if e in proving.get(f, set())}
    found = {f for _, f in correct_tags}
    wrong = len(tagged) - len(correct_tags)

    flags = [
        FlagResult(
            id=f.id,
            label=f.label,
            found=f.id in found,
            evidence=f.evidence,
            sources=f.sources,
        )
        for f in key.flags
    ]
    questions = [
        QuestionResult(
            id=q.id,
            text=q.text,
            your_answer=answers.get(q.id),
            answer=q.answer,
            correct=answers.get(q.id) == q.answer,
        )
        for q in key.questions
    ]
    right = sum(q.correct for q in questions)

    total = (
        FLAG_POINTS * len(found) / len(key.flags)
        + QUESTION_POINTS * right / len(key.questions)
        - WRONG_TAG_PENALTY * wrong
    )
    return ResultOut(
        score=max(0, min(100, round(total))),
        flags_found=len(found),
        flags_total=len(key.flags),
        wrong_tags=wrong,
        questions_correct=right,
        flags=flags,
        questions=questions,
    )


def check_answers(key: AnswerKey, answers: dict[str, str]) -> None:
    options = {q.id: {o.id for o in q.options} for q in key.questions}
    for question_id, option_id in answers.items():
        if option_id not in options.get(question_id, set()):
            raise InvalidAnswerError(question_id)


def check_timeline(key: AnswerKey, timeline: list[str]) -> None:
    if timeline and sorted(timeline) != sorted(e.id for e in key.timeline):
        raise InvalidAnswerError("timeline")


def timeline_correct(key: AnswerKey, timeline: list[str] | None) -> int | None:
    if not timeline:
        return None
    return sum(a == e.id for a, e in zip(timeline, key.timeline, strict=True))


def rank(score: int, mistakes: int) -> str:
    level = sum(score >= cut for cut in RANK_CUTS)
    if mistakes >= RANK_MISTAKES:
        level = max(0, level - 1)
    return RANKS[level]


def wrong_bags(db: Session, game: GameSession) -> int:
    query = select(func.count()).where(
        Unlock.session_id == game.id, Unlock.key.startswith("misbag:")
    )
    return db.scalar(query) or 0


def _full_result(
    key: AnswerKey,
    tagged: list[tuple[str, str]],
    report: CaseReport,
) -> ResultOut:
    result = score(key, tagged, report.answers)
    result.wrong_bags = report.wrong_bags
    result.timeline_correct = timeline_correct(key, report.timeline)
    result.timeline_total = len(key.timeline)
    result.rank = rank(result.score, result.wrong_tags + report.wrong_bags)
    result.pins = [Pin.model_validate(p) for p in report.pins or []]
    return result


def submit_report(
    db: Session,
    game: GameSession,
    answers: dict[str, str],
    timeline: list[str] | None = None,
    pins: list[Pin] | None = None,
) -> ResultOut:
    tagged = [(t.evidence_id, t.flag_id) for t in tags(db, game)]
    if len(tagged) < MIN_TAGS:
        raise NotEnoughTagsError
    key = load_answer_key(game.case_id)
    check_answers(key, answers)
    check_timeline(key, timeline or [])
    scored = score(key, tagged, answers)

    report = CaseReport(
        session_id=game.id,
        answers=answers,
        flags_found=scored.flags_found,
        flags_total=scored.flags_total,
        wrong_tags=scored.wrong_tags,
        questions_correct=scored.questions_correct,
        score=scored.score,
        wrong_bags=wrong_bags(db, game),
        timeline=timeline or None,
        timeline_correct=timeline_correct(key, timeline),
        pins=[p.model_dump() for p in pins or []],
    )
    db.add(report)
    game.finished_at = func.now()
    db.commit()
    return _full_result(key, tagged, report)


def result(db: Session, game: GameSession) -> ResultOut | None:
    report = db.get(CaseReport, game.id)
    if report is None:
        return None
    key = load_answer_key(game.case_id)
    return _full_result(
        key, [(t.evidence_id, t.flag_id) for t in tags(db, game)], report
    )
