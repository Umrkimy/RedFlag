"""create collected_evidence table

Revision ID: 04ebfd9cbed8
Revises: 18d17d0344c3
Create Date: 2026-12-08 14:49:18.968896

"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "04ebfd9cbed8"
down_revision: str | Sequence[str] | None = "18d17d0344c3"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.create_table(
        "collected_evidence",
        sa.Column("session_id", sa.Uuid(), nullable=False),
        sa.Column("evidence_id", sa.String(length=50), nullable=False),
        sa.Column(
            "collected_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.ForeignKeyConstraint(
            ["session_id"], ["game_sessions.id"], ondelete="CASCADE"
        ),
        sa.PrimaryKeyConstraint("session_id", "evidence_id"),
    )


def downgrade() -> None:
    op.drop_table("collected_evidence")
