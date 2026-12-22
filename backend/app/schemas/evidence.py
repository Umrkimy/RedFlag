from typing import Literal

from pydantic import BaseModel, model_validator

Kind = Literal["chat", "sms", "post", "receipt", "document", "web"]
Location = Literal["aina_phone", "aina_laptop", "desk"]
Spot = Literal[
    "instagram",
    "whatsapp",
    "telegram",
    "gallery",
    "messages",
    "bank",
    "browser",
    "mail",
    "files",
    "papers",
]
SPOTS: dict[str, set[str]] = {
    "aina_phone": {"instagram", "whatsapp", "telegram", "gallery", "messages", "bank"},
    "aina_laptop": {"browser", "mail", "files"},
    "desk": {"papers"},
}


class Evidence(BaseModel):
    id: str
    title: str
    kind: Kind
    location: Location
    spot: Spot
    content: str
    purpose: str
    decoy: bool = False
    search: list[str] = []
    reveal_after: str | None = None

    @model_validator(mode="after")
    def check_spot(self):
        if self.spot not in SPOTS[self.location]:
            raise ValueError(f"{self.id}: {self.spot} is not in {self.location}")
        return self


class EvidenceOut(BaseModel):
    id: str
    title: str
    kind: Kind
    spot: Spot
    content: str


class EvidenceCatalogue(BaseModel):
    items: list[Evidence]
    locks: dict[str, str] = {}

    @model_validator(mode="after")
    def check_unique_ids(self):
        ids = [item.id for item in self.items]
        duplicates = {i for i in ids if ids.count(i) > 1}
        if duplicates:
            raise ValueError(f"duplicate evidence ids: {sorted(duplicates)}")
        return self

    @model_validator(mode="after")
    def check_locks_and_reveals(self):
        places = set(SPOTS) | set().union(*SPOTS.values())
        unknown = set(self.locks) - places
        if unknown:
            raise ValueError(f"locks on unknown places: {sorted(unknown)}")
        real = {item.id for item in self.items if not item.decoy}
        for item in self.items:
            if item.reveal_after and item.reveal_after not in real:
                raise ValueError(
                    f"{item.id}: reveal_after {item.reveal_after} is not real evidence"
                )
        return self

    def find(self, evidence_id: str) -> Evidence | None:
        return next((item for item in self.items if item.id == evidence_id), None)

    def ids(self) -> set[str]:
        return {item.id for item in self.items}
