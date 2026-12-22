"""add self_registered to users

Revision ID: e3b8c1f04a92
Revises: d7a2b9e41c05
Create Date: 2026-12-22 13:00:00.000000

"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "e3b8c1f04a92"
down_revision: str | Sequence[str] | None = "d7a2b9e41c05"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.add_column(
        "users",
        sa.Column(
            "self_registered", sa.Boolean(), server_default=sa.false(), nullable=False
        ),
    )


def downgrade() -> None:
    op.drop_column("users", "self_registered")
