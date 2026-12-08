import yaml

from app.schemas.evidence import EvidenceCatalogue
from app.services import truth_sheet


def load_evidence(case_id: str) -> EvidenceCatalogue:
    path = truth_sheet.CASES_DIR / case_id / "evidence.yaml"
    data = yaml.safe_load(path.read_text(encoding="utf-8"))
    return EvidenceCatalogue.model_validate(data)
