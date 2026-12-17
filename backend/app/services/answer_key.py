import yaml

from app.schemas.answer_key import AnswerKey
from app.services import truth_sheet


def load_answer_key(case_id: str) -> AnswerKey:
    path = truth_sheet.CASES_DIR / case_id / "answer_key.yaml"
    data = yaml.safe_load(path.read_text(encoding="utf-8"))
    return AnswerKey.model_validate(data)
