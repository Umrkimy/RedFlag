"""create presented_evidence and chat_messages tables

Revision ID: ea34ec204ec6
Revises: 04ebfd9cbed8
Create Date: 2026-12-08 14:56:16.314916

"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "ea34ec204ec6"
down_revision: str | Sequence[str] | None = "04ebfd9cbed8"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.create_table(
        "chat_messages",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("session_id", sa.Uuid(), nullable=False),
        sa.Column("character_id", sa.String(length=50), nullable=False),
        sa.Column("role", sa.String(length=10), nullable=False),
        sa.Column("content", sa.Text(), nullable=False),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.ForeignKeyConstraint(
            ["session_id"], ["game_sessions.id"], ondelete="CASCADE"
        ),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index(
        op.f("ix_chat_messages_session_id"),
        "chat_messages",
        ["session_id"],
        unique=False,
    )
    op.create_table(
        "presented_evidence",
        sa.Column("session_id", sa.Uuid(), nullable=False),
        sa.Column("character_id", sa.String(length=50), nullable=False),
        sa.Column("evidence_id", sa.String(length=50), nullable=False),
        sa.Column(
            "presented_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.ForeignKeyConstraint(
            ["session_id"], ["game_sessions.id"], ondelete="CASCADE"
        ),
        sa.PrimaryKeyConstraint("session_id", "character_id", "evidence_id"),
    )


def downgrade() -> None:
    op.drop_table("presented_evidence")
    op.drop_index(op.f("ix_chat_messages_session_id"), table_name="chat_messages")
    op.drop_table("chat_messages")
