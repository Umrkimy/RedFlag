from typing import Literal

from pydantic import BaseModel, model_validator


class Evidence(BaseModel):
    id: str
    title: str
    kind: Literal["chat", "sms", "post", "receipt", "document", "web"]
    location: Literal["aina_phone", "aina_laptop", "desk"]
    content: str
    purpose: str


class EvidenceCatalogue(BaseModel):
    items: list[Evidence]

    @model_validator(mode="after")
    def check_unique_ids(self):
        ids = [item.id for item in self.items]
        duplicates = {i for i in ids if ids.count(i) > 1}
        if duplicates:
            raise ValueError(f"duplicate evidence ids: {sorted(duplicates)}")
        return self

    def ids(self) -> set[str]:
        return {item.id for item in self.items}
