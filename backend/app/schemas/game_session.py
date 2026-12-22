import uuid
from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field

from app.schemas.evidence import Location, Spot


class SessionCreate(BaseModel):
    case_id: str = Field(pattern=r"^[a-zA-Z0-9_-]+$")


class SessionOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    case_id: str
    variant: str
    started_at: datetime


class ExploreRequest(BaseModel):
    location: Location
    spot: Spot | None = None
    code: str | None = Field(default=None, max_length=20)
