import pytest
from pydantic import ValidationError

from app.schemas.evidence import EvidenceCatalogue
from app.services import truth_sheet
from app.services.evidence import load_evidence
from app.services.truth_sheet import load_truth_sheet

CASES = [p.name for p in truth_sheet.CASES_DIR.iterdir() if p.is_dir()]


def test_load_evidence():
    catalogue = load_evidence("case1")

    assert "ev_bank_transfer_receipt" in catalogue.ids()


@pytest.mark.parametrize("case_id", CASES)
def test_truth_sheet_references_exist(case_id):
    evidence_ids = load_evidence(case_id).ids()
    folder = truth_sheet.CASES_DIR / case_id / "characters"

    for path in folder.glob("*.yaml"):
        sheet = load_truth_sheet(case_id, path.stem)
        refs = [s.unlock_by for s in sheet.hides] + [
            lie.exposed_by for lie in sheet.lies
        ]
        missing = set(refs) - evidence_ids
        assert not missing, f"{path.name} references unknown evidence: {missing}"


def test_duplicate_evidence_id(tmp_path, monkeypatch):
    folder = tmp_path / "case1"
    folder.mkdir()
    item = "  - {id: ev_a, title: A, kind: sms, location: desk, spot: papers, content: x, purpose: y}\n"
    (folder / "evidence.yaml").write_text("items:\n" + item + item)
    monkeypatch.setattr(truth_sheet, "CASES_DIR", tmp_path)

    with pytest.raises(ValidationError):
        load_evidence("case1")


def item(evidence_id, **extra):
    return {
        "id": evidence_id,
        "title": "t",
        "kind": "document",
        "location": "desk",
        "spot": "papers",
        "content": "c",
        "purpose": "p",
        **extra,
    }


def test_lock_on_unknown_place():
    with pytest.raises(ValidationError):
        EvidenceCatalogue(items=[item("ev_a")], locks={"garage": "1"})


def test_reveal_after_must_be_real_evidence():
    with pytest.raises(ValidationError):
        EvidenceCatalogue(
            items=[item("dc_a", decoy=True), item("ev_b", reveal_after="dc_a")]
        )
