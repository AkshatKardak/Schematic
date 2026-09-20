"""expand scene template types to 8 topologies

Revision ID: 0005
Revises: 0004
Create Date: 2026-09-20
"""
from alembic import op
import sqlalchemy as sa

revision = '0005'
down_revision = '0004'
branch_labels = None
depends_on = None

NEW_TEMPLATES = (
    "'linear_pipeline',"
    "'hub_spoke',"
    "'warehouse_grid',"
    "'branching',"
    "'event_driven_mesh',"
    "'cqrs_event_sourcing',"
    "'microservices_dag',"
    "'serverless_edge'"
)

OLD_TEMPLATES = (
    "'linear_pipeline',"
    "'hub_spoke',"
    "'warehouse_grid',"
    "'branching'"
)


def upgrade() -> None:
    # Drop existing check constraint and recreate with 8 template types
    try:
        op.drop_constraint('ck_scene_template_type', 'scenes', type_='check')
    except Exception:
        pass
    op.create_check_constraint(
        'ck_scene_template_type',
        'scenes',
        f"template_type IN ({NEW_TEMPLATES})"
    )


def downgrade() -> None:
    try:
        op.drop_constraint('ck_scene_template_type', 'scenes', type_='check')
    except Exception:
        pass
    op.create_check_constraint(
        'ck_scene_template_type',
        'scenes',
        f"template_type IN ({OLD_TEMPLATES})"
    )
