"""add player_id to game_sessions and consent_at to users

Revision ID: 1130e75dc1f5
Revises: ac213960a43d
Create Date: 2026-12-08 21:06:58.403964

"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "1130e75dc1f5"
down_revision: str | Sequence[str] | None = "ac213960a43d"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


FK_NAME = "fk_game_sessions_player_id_users"


def upgrade() -> None:
    # Sessions created before login have no owner and are test data only.
    op.execute("DELETE FROM game_sessions")
    op.add_column("game_sessions", sa.Column("player_id", sa.Integer(), nullable=False))
    op.create_index(
        op.f("ix_game_sessions_player_id"), "game_sessions", ["player_id"], unique=False
    )
    op.create_foreign_key(
        FK_NAME, "game_sessions", "users", ["player_id"], ["id"], ondelete="CASCADE"
    )
    op.add_column(
        "users", sa.Column("consent_at", sa.DateTime(timezone=True), nullable=True)
    )


def downgrade() -> None:
    op.drop_column("users", "consent_at")
    op.drop_constraint(FK_NAME, "game_sessions", type_="foreignkey")
    op.drop_index(op.f("ix_game_sessions_player_id"), table_name="game_sessions")
    op.drop_column("game_sessions", "player_id")
