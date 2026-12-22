from typing import Literal

from pydantic import BaseModel, ConfigDict, Field

SAFE_ID = r"^[a-zA-Z0-9_-]+$"


class ChatMessage(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    role: Literal["user", "assistant"]
    content: str


class ChatRequest(BaseModel):
    character_id: str = Field(pattern=SAFE_ID)
    message: str = Field(min_length=1, max_length=500)


class PresentRequest(BaseModel):
    character_id: str = Field(pattern=SAFE_ID)
    evidence_id: str = Field(pattern=SAFE_ID)


class ChatResponse(BaseModel):
    reply: str
    breakthrough: bool = False
    messages_left: int


class MessagesLeftOut(BaseModel):
    messages_left: int
