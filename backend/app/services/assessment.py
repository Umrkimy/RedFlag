import random
from pathlib import Path

import yaml
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models import AssessmentResult, GameSession, User
from app.schemas.answer_key import Question
from app.schemas.assessment import ComparisonOut, QuestionBank, StatusOut

QUESTIONS_FILE = Path(__file__).parent.parent.parent / "assessment" / "questions.yaml"

PRE, POST, SUS = "pre_test", "post_test", "sus"


class AlreadySubmittedError(Exception):
    pass


class NotReadyError(Exception):
    pass


class InvalidAnswerError(Exception):
    pass


def load_questions() -> QuestionBank:
    data = yaml.safe_load(QUESTIONS_FILE.read_text(encoding="utf-8"))
    return QuestionBank.model_validate(data)


def assigned(user: User, kind: str) -> list[Question]:
    pick = 0 if kind == PRE else 1
    questions = []
    for topic in load_questions().topics:
        rng = random.Random(f"{user.id}:{topic.id}")
        order = rng.sample(topic.questions, len(topic.questions))
        question = order[pick]
        options = rng.sample(question.options, len(question.options))
        questions.append(question.model_copy(update={"options": options}))
    return questions


def get_result(db: Session, user: User, kind: str) -> AssessmentResult | None:
    query = select(AssessmentResult).where(
        AssessmentResult.player_id == user.id, AssessmentResult.kind == kind
    )
    return db.scalar(query)


def status(db: Session, user: User) -> StatusOut:
    return StatusOut(
        pre_test=get_result(db, user, PRE) is not None,
        case_finished=has_finished_case(db, user),
        post_test=get_result(db, user, POST) is not None,
        sus=get_result(db, user, SUS) is not None,
    )


def has_finished_case(db: Session, user: User) -> bool:
    query = select(GameSession.id).where(
        GameSession.player_id == user.id, GameSession.finished_at.is_not(None)
    )
    return db.scalar(query.limit(1)) is not None


def mark_test(user: User, kind: str, answers: dict[str, str]) -> int:
    questions = assigned(user, kind)
    options = {q.id: {o.id for o in q.options} for q in questions}
    if set(answers) != set(options):
        raise InvalidAnswerError("answer every question once")
    for question_id, option_id in answers.items():
        if option_id not in options[question_id]:
            raise InvalidAnswerError(question_id)
    return sum(answers[q.id] == q.answer for q in questions)


def sus_score(answers: dict[str, int]) -> float:
    items = [i.id for i in load_questions().sus]
    if set(answers) != set(items) or not all(1 <= v <= 5 for v in answers.values()):
        raise InvalidAnswerError("rate every item from 1 to 5")
    total = sum(
        answers[item] - 1 if n % 2 == 0 else 5 - answers[item]
        for n, item in enumerate(items)
    )
    return total * 2.5


def save(
    db: Session, user: User, kind: str, answers: dict, score: float, max_score: int
) -> None:
    db.add(
        AssessmentResult(
            player_id=user.id,
            kind=kind,
            answers=answers,
            score=score,
            max_score=max_score,
        )
    )
    db.commit()


def submit_pre_test(db: Session, user: User, answers: dict[str, str]) -> None:
    if get_result(db, user, PRE) is not None:
        raise AlreadySubmittedError(PRE)
    save(db, user, PRE, answers, mark_test(user, PRE, answers), len(answers))


def submit_post_test(db: Session, user: User, answers: dict[str, str]) -> ComparisonOut:
    pre = get_result(db, user, PRE)
    if pre is None or not has_finished_case(db, user):
        raise NotReadyError("Finish the pre-test and a case first")
    if get_result(db, user, POST) is not None:
        raise AlreadySubmittedError(POST)
    score = mark_test(user, POST, answers)
    save(db, user, POST, answers, score, len(answers))
    return ComparisonOut(
        pre_score=int(pre.score), post_score=score, max_score=len(answers)
    )


def submit_sus(db: Session, user: User, answers: dict[str, int]) -> None:
    if get_result(db, user, POST) is None:
        raise NotReadyError("Finish the post-test first")
    if get_result(db, user, SUS) is not None:
        raise AlreadySubmittedError(SUS)
    save(db, user, SUS, answers, sus_score(answers), 100)
