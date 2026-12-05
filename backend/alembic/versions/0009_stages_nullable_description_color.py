"""Make stages.description and stages.color nullable to match Stage ORM model

Revision ID: 0009
Revises: 0008
Create Date: 2026-12-05 17:15:00.000000+00:00

"""
from __future__ import annotations

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa

revision: str = "0009"
down_revision: Union[str, None] = "0008"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    with op.batch_alter_table("stages", schema=None) as batch_op:
        batch_op.alter_column(
            "description",
            existing_type=sa.String(),
            nullable=True,
        )
        batch_op.alter_column(
            "color",
            existing_type=sa.String(),
            nullable=True,
        )


def downgrade() -> None:
    op.execute("UPDATE stages SET description = '' WHERE description IS NULL")
    op.execute("UPDATE stages SET color = '#A67C3D' WHERE color IS NULL")
    with op.batch_alter_table("stages", schema=None) as batch_op:
        batch_op.alter_column(
            "color",
            existing_type=sa.String(),
            nullable=False,
        )
        batch_op.alter_column(
            "description",
            existing_type=sa.String(),
            nullable=False,
        )
