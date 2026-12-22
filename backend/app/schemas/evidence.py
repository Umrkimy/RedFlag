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
    locks: dict[Location, str] = {}

    @model_validator(mode="after")
    def check_unique_ids(self):
        ids = [item.id for item in self.items]
        duplicates = {i for i in ids if ids.count(i) > 1}
        if duplicates:
            raise ValueError(f"duplicate evidence ids: {sorted(duplicates)}")
        return self

    def ids(self) -> set[str]:
        return {item.id for item in self.items}
