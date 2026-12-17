"""create assessment_results table

Revision ID: 8c3f6a2e4b71
Revises: 5b7e2c1d9a40
Create Date: 2026-12-17 21:00:00.000000

"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "8c3f6a2e4b71"
down_revision: str | Sequence[str] | None = "5b7e2c1d9a40"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.create_table(
        "assessment_results",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("player_id", sa.Integer(), nullable=False),
        sa.Column("kind", sa.String(length=10), nullable=False),
        sa.Column("answers", sa.JSON(), nullable=False),
        sa.Column("score", sa.Float(), nullable=False),
        sa.Column("max_score", sa.Integer(), nullable=False),
        sa.Column(
            "submitted_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.ForeignKeyConstraint(["player_id"], ["users.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("player_id", "kind"),
    )
    op.create_index(
        op.f("ix_assessment_results_player_id"),
        "assessment_results",
        ["player_id"],
    )


def downgrade() -> None:
    op.drop_index(
        op.f("ix_assessment_results_player_id"), table_name="assessment_results"
    )
    op.drop_table("assessment_results")
