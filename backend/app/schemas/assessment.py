from pydantic import BaseModel, Field, model_validator

from app.schemas.answer_key import Question


class SusItem(BaseModel):
    id: str
    text: str


class Topic(BaseModel):
    id: str
    questions: list[Question] = Field(min_length=2)


class QuestionBank(BaseModel):
    topics: list[Topic]
    sus: list[SusItem]

    @model_validator(mode="after")
    def check_unique_ids(self):
        ids = [q.id for t in self.topics for q in t.questions]
        if len(ids) != len(set(ids)):
            raise ValueError("duplicate question ids")
        return self


class TestAnswers(BaseModel):
    answers: dict[str, str]


class SusAnswers(BaseModel):
    answers: dict[str, int]


class StatusOut(BaseModel):
    pre_test: bool
    case_finished: bool
    post_test: bool
    sus: bool


class ComparisonOut(BaseModel):
    pre_score: int
    post_score: int
    max_score: int
