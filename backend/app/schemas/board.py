from pydantic import BaseModel, ConfigDict, Field

from app.schemas.chat import SAFE_ID


class TagRequest(BaseModel):
    evidence_id: str = Field(pattern=SAFE_ID)
    flag_id: str = Field(pattern=SAFE_ID)


class TagOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    evidence_id: str
    flag_id: str


class FlagOption(BaseModel):
    id: str
    label: str


class OptionOut(BaseModel):
    id: str
    text: str


class QuestionOut(BaseModel):
    id: str
    text: str
    options: list[OptionOut]


class BoardOut(BaseModel):
    points_left: int
    total_points: int
    finished: bool
    min_tags: int
    flags: list[FlagOption]
    tags: list[TagOut]
    questions: list[QuestionOut]


class ReportRequest(BaseModel):
    answers: dict[str, str]


class FlagResult(BaseModel):
    id: str
    label: str
    found: bool
    evidence: list[str]
    sources: list[str]


class QuestionResult(BaseModel):
    id: str
    text: str
    your_answer: str | None
    answer: str
    correct: bool


class ResultOut(BaseModel):
    score: int
    flags_found: int
    flags_total: int
    wrong_tags: int
    questions_correct: int
    flags: list[FlagResult]
    questions: list[QuestionResult]


class Citation(BaseModel):
    id: str
    title: str
    publisher: str
    url: str


class DebriefFlag(BaseModel):
    id: str
    label: str
    found: bool
    evidence: list[str]
    explanation: str
    citations: list[Citation]


class DebriefOut(BaseModel):
    score: int
    flags_found: int
    flags_total: int
    wrong_tags: int
    flags: list[DebriefFlag]
    questions: list[QuestionResult]
    advice: str
    advice_citations: list[Citation]
