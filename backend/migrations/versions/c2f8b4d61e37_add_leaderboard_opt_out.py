"""add leaderboard opt-out to users

Revision ID: c2f8b4d61e37
Revises: a7d3e9c15b20
Create Date: 2026-12-22 18:30:00.000000

"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "c2f8b4d61e37"
down_revision: str | Sequence[str] | None = "a7d3e9c15b20"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.add_column(
        "users",
        sa.Column(
            "on_leaderboard", sa.Boolean(), server_default=sa.true(), nullable=False
        ),
    )


def downgrade() -> None:
    op.drop_column("users", "on_leaderboard")
