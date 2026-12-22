from pydantic import BaseModel


class LeaderboardRow(BaseModel):
    place: int
    username: str
    score: int
    mistakes: int
    rank: str
    you: bool


class LeaderboardOut(BaseModel):
    rows: list[LeaderboardRow]
    you: LeaderboardRow | None
    visible: bool


class VisibilityRequest(BaseModel):
    visible: bool
