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


@router.get(
    "/status",
    response_model=StatusOut,
    tags=["Research tests"],
    summary="Where the player is in the study",
    description="Which steps are done: pre-test, case, post-test, SUS. The frontend uses it to send the player to the right page.",
)
def get_status(user: CurrentUser, db: DbSession):
    return assessment.status(db, user)


@router.get(
    "/pre-test",
    response_model=list[QuestionOut],
    tags=["Research tests"],
    summary="Get pre-test questions",
    description="The scam-awareness questions this player gets before playing (no answers included).",
)
def get_pre_test(user: CurrentUser):
    return [q.model_dump() for q in assessment.assigned(user, assessment.PRE)]


@router.get(
    "/post-test",
    response_model=list[QuestionOut],
    tags=["Research tests"],
    summary="Get post-test questions",
    description="The questions after playing, used to measure learning against the pre-test.",
)
def get_post_test(user: CurrentUser):
    return [q.model_dump() for q in assessment.assigned(user, assessment.POST)]


@router.get(
    "/sus",
    response_model=list[SusItem],
    tags=["Research tests"],
    summary="Get the SUS questionnaire",
    description="The 10 System Usability Scale statements (1 to 5).",
)
def get_sus(user: CurrentUser):
    return assessment.load_questions().sus


@router.post(
    "/pre-test",
    response_model=StatusOut,
    status_code=201,
    tags=["Research tests"],
    summary="Submit the pre-test",
    description="Saves and marks the pre-test. Needs consent first. Can only be done once.",
)
def submit_pre_test(req: TestAnswers, user: CurrentUser, db: DbSession):
    if not user.consented:
        raise HTTPException(status_code=403, detail="Consent required")
    try:
        assessment.submit_pre_test(db, user, req.answers)
    except ERRORS as e:
        raise to_http(e) from None
    return assessment.status(db, user)


@router.post(
    "/post-test",
    response_model=ComparisonOut,
    status_code=201,
    tags=["Research tests"],
    summary="Submit the post-test",
    description="Saves and marks the post-test and returns the before/after comparison.",
)
def submit_post_test(req: TestAnswers, user: CurrentUser, db: DbSession):
    try:
        return assessment.submit_post_test(db, user, req.answers)
    except ERRORS as e:
        raise to_http(e) from None


@router.post(
    "/sus",
    response_model=StatusOut,
    status_code=201,
    tags=["Research tests"],
    summary="Submit the SUS questionnaire",
    description="Saves the usability answers. This is the last step of the study.",
)
def submit_sus(req: SusAnswers, user: CurrentUser, db: DbSession):
    try:
        assessment.submit_sus(db, user, req.answers)
    except ERRORS as e:
        raise to_http(e) from None
    return assessment.status(db, user)
