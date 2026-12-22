"""add wrong bags, timeline and pins to case reports

Revision ID: a7d3e9c15b20
Revises: f1c4a7d2b8e6
Create Date: 2026-12-22 18:00:00.000000

"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "a7d3e9c15b20"
down_revision: str | Sequence[str] | None = "f1c4a7d2b8e6"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.add_column(
        "case_reports",
        sa.Column("wrong_bags", sa.Integer(), server_default="0", nullable=False),
    )
    op.add_column("case_reports", sa.Column("timeline", sa.JSON(), nullable=True))
    op.add_column(
        "case_reports", sa.Column("timeline_correct", sa.Integer(), nullable=True)
    )
    op.add_column("case_reports", sa.Column("pins", sa.JSON(), nullable=True))


def downgrade() -> None:
    op.drop_column("case_reports", "pins")
    op.drop_column("case_reports", "timeline_correct")
    op.drop_column("case_reports", "timeline")
    op.drop_column("case_reports", "wrong_bags")
