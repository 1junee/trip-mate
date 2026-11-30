"""create places

Revision ID: 0001
Revises:
Create Date: 2026-11-30
"""

from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op

revision: str = "0001"
down_revision: Union[str, None] = None
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "places",
        sa.Column("contentid", sa.String(length=20), nullable=False),
        sa.Column("contenttypeid", sa.String(length=10), nullable=False),
        sa.Column("title", sa.String(length=200), nullable=False),
        sa.Column("addr1", sa.String(length=300), nullable=False),
        sa.Column("firstimage", sa.String(length=500), nullable=False),
        sa.Column("cpyrhtDivCd", sa.String(length=20), nullable=False),
        sa.Column("mapx", sa.String(length=30), nullable=False),
        sa.Column("mapy", sa.String(length=30), nullable=False),
        sa.Column("modifiedtime", sa.String(length=20), nullable=False),
        sa.Column("overview", sa.Text(), nullable=False),
        sa.PrimaryKeyConstraint("contentid"),
    )


def downgrade() -> None:
    op.drop_table("places")
