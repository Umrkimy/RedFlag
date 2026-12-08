"""create game_sessions table

Revision ID: 18d17d0344c3
Revises:
Create Date: 2026-12-08 14:35:14.070055

"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "18d17d0344c3"
down_revision: str | Sequence[str] | None = None
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.create_table(
        "game_sessions",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("case_id", sa.String(length=50), nullable=False),
        sa.Column("variant", sa.String(length=1), nullable=False),
        sa.Column(
            "started_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.Column("finished_at", sa.DateTime(timezone=True), nullable=True),
        sa.PrimaryKeyConstraint("id"),
    )


def downgrade() -> None:
    op.drop_table("game_sessions")
