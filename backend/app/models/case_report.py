import uuid
from datetime import datetime

from sqlalchemy import JSON, DateTime, ForeignKey, func
from sqlalchemy.orm import Mapped, mapped_column

from app.core.db import Base


class CaseReport(Base):
    __tablename__ = "case_reports"

    session_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("game_sessions.id", ondelete="CASCADE"), primary_key=True
    )
    answers: Mapped[dict[str, str]] = mapped_column(JSON)
    flags_found: Mapped[int]
    flags_total: Mapped[int]
    wrong_tags: Mapped[int]
    questions_correct: Mapped[int]
    score: Mapped[int]
    wrong_bags: Mapped[int] = mapped_column(default=0, server_default="0")
    timeline: Mapped[list[str] | None] = mapped_column(JSON)
    timeline_correct: Mapped[int | None]
    pins: Mapped[list[dict] | None] = mapped_column(JSON)
    submitted_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )
