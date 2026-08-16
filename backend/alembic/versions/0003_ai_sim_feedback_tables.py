"""add AI generation, simulation, and viewer feedback tables

Revision ID: 0003
Revises: 0002
Create Date: 2026-08-11
"""
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

revision = '0003'
down_revision = '0002'
branch_labels = None
depends_on = None


def upgrade() -> None:
    # ai_generation_jobs
    op.create_table(
        'ai_generation_jobs',
        sa.Column('id', sa.String(length=64), nullable=False),
        sa.Column('project_id', sa.Integer(), nullable=False),
        sa.Column('user_id', sa.Integer(), nullable=False),
        sa.Column('status', sa.String(length=30), nullable=False, server_default='pending'),
        sa.Column('input_type', sa.String(length=50), nullable=False),
        sa.Column('input_payload', postgresql.JSONB(astext_type=sa.Text()), nullable=False),
        sa.Column('options_json', postgresql.JSONB(astext_type=sa.Text()), nullable=False),
        sa.Column('result_json', postgresql.JSONB(astext_type=sa.Text()), nullable=True),
        sa.Column('confidence_score', sa.Float(), server_default='0.9', nullable=False),
        sa.Column('assumptions_json', postgresql.JSONB(astext_type=sa.Text()), nullable=True),
        sa.Column('warnings_json', postgresql.JSONB(astext_type=sa.Text()), nullable=True),
        sa.Column('error_message', sa.Text(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.ForeignKeyConstraint(['project_id'], ['projects.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['user_id'], ['users.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_index('ix_ai_generation_jobs_project_id', 'ai_generation_jobs', ['project_id'])
    op.create_index('ix_ai_generation_jobs_user_id', 'ai_generation_jobs', ['user_id'])

    # ai_source_references
    op.create_table(
        'ai_source_references',
        sa.Column('id', sa.String(length=64), nullable=False),
        sa.Column('generation_job_id', sa.String(length=64), nullable=False),
        sa.Column('scene_id', sa.String(length=64), nullable=True),
        sa.Column('stage_id', sa.String(length=64), nullable=True),
        sa.Column('source_type', sa.String(length=50), nullable=False, server_default='file'),
        sa.Column('uri', sa.String(length=512), nullable=False),
        sa.Column('commit_sha', sa.String(length=64), nullable=True),
        sa.Column('line_start', sa.Integer(), nullable=True),
        sa.Column('line_end', sa.Integer(), nullable=True),
        sa.Column('snippet', sa.Text(), nullable=True),
        sa.Column('confidence', sa.Float(), server_default='1.0', nullable=False),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.ForeignKeyConstraint(['generation_job_id'], ['ai_generation_jobs.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['scene_id'], ['scenes.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['stage_id'], ['stages.id'], ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_index('ix_ai_source_references_job_id', 'ai_source_references', ['generation_job_id'])

    # simulation_definitions
    op.create_table(
        'simulation_definitions',
        sa.Column('id', sa.String(length=64), nullable=False),
        sa.Column('scene_id', sa.String(length=64), nullable=False),
        sa.Column('name', sa.String(length=255), nullable=False),
        sa.Column('description', sa.Text(), nullable=True),
        sa.Column('flow_type', sa.String(length=50), nullable=False, server_default='http'),
        sa.Column('steps_config', postgresql.JSONB(astext_type=sa.Text()), nullable=False),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.ForeignKeyConstraint(['scene_id'], ['scenes.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_index('ix_simulation_definitions_scene_id', 'simulation_definitions', ['scene_id'])

    # simulation_runs
    op.create_table(
        'simulation_runs',
        sa.Column('id', sa.String(length=64), nullable=False),
        sa.Column('simulation_definition_id', sa.String(length=64), nullable=False),
        sa.Column('scene_id', sa.String(length=64), nullable=False),
        sa.Column('user_id', sa.Integer(), nullable=False),
        sa.Column('status', sa.String(length=30), nullable=False, server_default='pending'),
        sa.Column('started_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.Column('completed_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('total_duration_ms', sa.Integer(), server_default='0', nullable=False),
        sa.Column('success', sa.Boolean(), server_default='true', nullable=False),
        sa.Column('summary', postgresql.JSONB(astext_type=sa.Text()), nullable=True),
        sa.ForeignKeyConstraint(['simulation_definition_id'], ['simulation_definitions.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['scene_id'], ['scenes.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['user_id'], ['users.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_index('ix_simulation_runs_def_id', 'simulation_runs', ['simulation_definition_id'])
    op.create_index('ix_simulation_runs_scene_id', 'simulation_runs', ['scene_id'])

    # simulation_events
    op.create_table(
        'simulation_events',
        sa.Column('id', sa.String(length=64), nullable=False),
        sa.Column('run_id', sa.String(length=64), nullable=False),
        sa.Column('stage_id', sa.String(length=64), nullable=True),
        sa.Column('step_index', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('action', sa.String(length=50), nullable=False, server_default='http_request'),
        sa.Column('status', sa.String(length=30), nullable=False, server_default='success'),
        sa.Column('duration_ms', sa.Integer(), server_default='0', nullable=False),
        sa.Column('request_payload', postgresql.JSONB(astext_type=sa.Text()), nullable=True),
        sa.Column('response_payload', postgresql.JSONB(astext_type=sa.Text()), nullable=True),
        sa.Column('error_message', sa.Text(), nullable=True),
        sa.Column('timestamp', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.ForeignKeyConstraint(['run_id'], ['simulation_runs.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['stage_id'], ['stages.id'], ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_index('ix_simulation_events_run_id', 'simulation_events', ['run_id'])

    # viewer_feedback
    op.create_table(
        'viewer_feedback',
        sa.Column('id', sa.String(length=64), nullable=False),
        sa.Column('scene_id', sa.String(length=64), nullable=False),
        sa.Column('stage_id', sa.String(length=64), nullable=True),
        sa.Column('session_id', sa.String(length=64), nullable=False),
        sa.Column('rating', sa.String(length=30), nullable=False, server_default='useful'),
        sa.Column('comment', sa.Text(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.ForeignKeyConstraint(['scene_id'], ['scenes.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['stage_id'], ['stages.id'], ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_index('ix_viewer_feedback_scene_id', 'viewer_feedback', ['scene_id'])


def downgrade() -> None:
    op.drop_table('viewer_feedback')
    op.drop_table('simulation_events')
    op.drop_table('simulation_runs')
    op.drop_table('simulation_definitions')
    op.drop_table('ai_source_references')
    op.drop_table('ai_generation_jobs')
