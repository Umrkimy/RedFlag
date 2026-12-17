"""create tags and case_reports tables, add points_used to game_sessions

Revision ID: 5b7e2c1d9a40
Revises: 1130e75dc1f5
Create Date: 2026-12-17 16:00:00.000000

"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "5b7e2c1d9a40"
down_revision: str | Sequence[str] | None = "1130e75dc1f5"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.add_column(
        "game_sessions",
        sa.Column("points_used", sa.Integer(), server_default="0", nullable=False),
    )
    op.create_table(
        "tags",
        sa.Column("session_id", sa.Uuid(), nullable=False),
        sa.Column("evidence_id", sa.String(length=50), nullable=False),
        sa.Column("flag_id", sa.String(length=50), nullable=False),
        sa.Column(
            "tagged_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.ForeignKeyConstraint(
            ["session_id"], ["game_sessions.id"], ondelete="CASCADE"
        ),
        sa.PrimaryKeyConstraint("session_id", "evidence_id", "flag_id"),
    )
    op.create_table(
        "case_reports",
        sa.Column("session_id", sa.Uuid(), nullable=False),
        sa.Column("answers", sa.JSON(), nullable=False),
        sa.Column("flags_found", sa.Integer(), nullable=False),
        sa.Column("flags_total", sa.Integer(), nullable=False),
        sa.Column("wrong_tags", sa.Integer(), nullable=False),
        sa.Column("questions_correct", sa.Integer(), nullable=False),
        sa.Column("score", sa.Integer(), nullable=False),
        sa.Column(
            "submitted_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.ForeignKeyConstraint(
            ["session_id"], ["game_sessions.id"], ondelete="CASCADE"
        ),
        sa.PrimaryKeyConstraint("session_id"),
    )


def downgrade() -> None:
    op.drop_table("case_reports")
    op.drop_table("tags")
    op.drop_column("game_sessions", "points_used")
