"""add visibility and share_slug to projects

Revision ID: 0004
Revises: 0003
Create Date: 2026-08-29
"""
from alembic import op
import sqlalchemy as sa


revision = '0004'
down_revision = '0003'
branch_labels = None
depends_on = None


def upgrade() -> None:
    # Add visibility and share_slug to projects table if not present
    op.add_column('projects', sa.Column('visibility', sa.String(length=20), server_default='private', nullable=False))
    op.add_column('projects', sa.Column('share_slug', sa.String(length=36), nullable=True))
    op.create_unique_constraint('uq_projects_share_slug', 'projects', ['share_slug'])


def downgrade() -> None:
    op.drop_constraint('uq_projects_share_slug', 'projects', type_='unique')
    op.drop_column('projects', 'share_slug')
    op.drop_column('projects', 'visibility')
