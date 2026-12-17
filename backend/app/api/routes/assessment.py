from fastapi import APIRouter, HTTPException

from app.api.deps import CurrentUser, DbSession
from app.schemas.assessment import (
    ComparisonOut,
    StatusOut,
    SusAnswers,
    SusItem,
    TestAnswers,
)
from app.schemas.board import QuestionOut
from app.services import assessment

router = APIRouter(prefix="/assessment")

ERRORS = (
    assessment.AlreadySubmittedError,
    assessment.NotReadyError,
    assessment.InvalidAnswerError,
)


def to_http(error: Exception) -> HTTPException:
    if isinstance(error, assessment.AlreadySubmittedError):
        return HTTPException(status_code=409, detail="Already submitted")
    if isinstance(error, assessment.NotReadyError):
        return HTTPException(status_code=403, detail=str(error))
    return HTTPException(status_code=422, detail=f"Invalid answers: {error}")


@router.get("/status", response_model=StatusOut)
def get_status(user: CurrentUser, db: DbSession):
    return assessment.status(db, user)


@router.get("/pre-test", response_model=list[QuestionOut])
def get_pre_test(user: CurrentUser):
    return [q.model_dump() for q in assessment.assigned(user, assessment.PRE)]


@router.get("/post-test", response_model=list[QuestionOut])
def get_post_test(user: CurrentUser):
    return [q.model_dump() for q in assessment.assigned(user, assessment.POST)]


@router.get("/sus", response_model=list[SusItem])
def get_sus(user: CurrentUser):
    return assessment.load_questions().sus


@router.post("/pre-test", response_model=StatusOut, status_code=201)
def submit_pre_test(req: TestAnswers, user: CurrentUser, db: DbSession):
    if not user.consented:
        raise HTTPException(status_code=403, detail="Consent required")
    try:
        assessment.submit_pre_test(db, user, req.answers)
    except ERRORS as e:
        raise to_http(e) from None
    return assessment.status(db, user)


@router.post("/post-test", response_model=ComparisonOut, status_code=201)
def submit_post_test(req: TestAnswers, user: CurrentUser, db: DbSession):
    try:
        return assessment.submit_post_test(db, user, req.answers)
    except ERRORS as e:
        raise to_http(e) from None


@router.post("/sus", response_model=StatusOut, status_code=201)
def submit_sus(req: SusAnswers, user: CurrentUser, db: DbSession):
    try:
        assessment.submit_sus(db, user, req.answers)
    except ERRORS as e:
        raise to_http(e) from None
    return assessment.status(db, user)
