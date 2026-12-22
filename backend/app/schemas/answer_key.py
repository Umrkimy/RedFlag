from pydantic import BaseModel, model_validator


class Flag(BaseModel):
    id: str
    label: str
    evidence: list[str]
    sources: list[str]
    search: str | None = None


class DecoyFlag(BaseModel):
    id: str
    label: str


class TimelineEvent(BaseModel):
    id: str
    text: str


class Option(BaseModel):
    id: str
    text: str


class Question(BaseModel):
    id: str
    text: str
    options: list[Option]
    answer: str

    @model_validator(mode="after")
    def check_answer(self):
        if self.answer not in {o.id for o in self.options}:
            raise ValueError(f"{self.id}: answer is not one of the options")
        return self


class AnswerKey(BaseModel):
    variant: str
    points: int
    flags: list[Flag]
    decoy_flags: list[DecoyFlag]
    decoy_evidence: list[str]
    questions: list[Question]
    timeline: list[TimelineEvent] = []

    @model_validator(mode="after")
    def check_unique_flags(self):
        ids = [f.id for f in self.flags] + [f.id for f in self.decoy_flags]
        if len(ids) != len(set(ids)):
            raise ValueError("duplicate flag ids")
        return self

    def flag_ids(self) -> set[str]:
        return {f.id for f in self.flags} | {f.id for f in self.decoy_flags}

    def evidence_refs(self) -> set[str]:
        refs = {e for f in self.flags for e in f.evidence}
        return refs | set(self.decoy_evidence)
