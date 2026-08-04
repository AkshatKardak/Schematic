"""add og_image_url, narration, presenter_notes, and scene_versions

Revision ID: 0002
Revises: 0001
Create Date: 2026-08-04
"""
from alembic import op
import sqlalchemy as sa


revision = '0002'
down_revision = '0001'
branch_labels = None
depends_on = None


def upgrade() -> None:
    # scenes.og_image_url
    op.add_column('scenes', sa.Column('og_image_url', sa.String(), nullable=True))

    # stages.narration_asset_id and stages.presenter_notes
    op.add_column('stages', sa.Column('narration_asset_id', sa.String(), nullable=True))
    op.add_column('stages', sa.Column('presenter_notes', sa.String(), server_default='', nullable=True))
    op.create_foreign_key('fk_stages_narration_asset_id', 'stages', 'assets', ['narration_asset_id'], ['id'], ondelete='SET NULL')

    # scene_versions table
    op.create_table(
        'scene_versions',
        sa.Column('id', sa.String(), nullable=False),
        sa.Column('scene_id', sa.String(), nullable=False),
        sa.Column('version_number', sa.Integer(), nullable=False),
        sa.Column('config_json_snapshot', sa.JSON(), nullable=False),
        sa.Column('change_summary', sa.String(), server_default='Published snapshot', nullable=False),
        sa.Column('created_by', sa.String(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(['scene_id'], ['scenes.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index('ix_scene_versions_scene_id', 'scene_versions', ['scene_id'])


def downgrade() -> None:
    op.drop_index('ix_scene_versions_scene_id', table_name='scene_versions')
    op.drop_table('scene_versions')
    op.drop_constraint('fk_stages_narration_asset_id', 'stages', type_='foreignkey')
    op.drop_column('stages', 'presenter_notes')
    op.drop_column('stages', 'narration_asset_id')
    op.drop_column('scenes', 'og_image_url')
