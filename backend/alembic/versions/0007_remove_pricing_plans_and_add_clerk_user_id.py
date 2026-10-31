"""Remove pricing plans, subscriptions, usage counters, and add clerk_user_id to users

Revision ID: 0007
Revises: 0006
Create Date: 2026-10-31 12:00:00.000000+00:00

"""
from typing import Sequence, Union
from datetime import datetime
from alembic import op
import sqlalchemy as sa

revision: str = '0007'
down_revision: Union[str, None] = '0006'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    bind = op.get_bind()
    insp = sa.inspect(bind)
    tables = insp.get_table_names()

    # 1. Drop pricing-specific tables in dependency order
    if 'usage_counters' in tables:
        op.drop_table('usage_counters')
    if 'subscriptions' in tables:
        op.drop_table('subscriptions')
    if 'plans' in tables:
        op.drop_table('plans')

    # 2. Add clerk_user_id column and make password_hash nullable for Clerk auth
    user_cols = [c['name'] for c in insp.get_columns('users')]
    user_indices = [idx['name'] for idx in insp.get_indexes('users')]
    with op.batch_alter_table('users') as batch_op:
        if 'clerk_user_id' not in user_cols:
            batch_op.add_column(sa.Column('clerk_user_id', sa.String(length=255), nullable=True))
        if 'ix_users_clerk_user_id' not in user_indices:
            batch_op.create_index('ix_users_clerk_user_id', ['clerk_user_id'], unique=True)
        batch_op.alter_column('password_hash', existing_type=sa.String(length=255), nullable=True)


def downgrade() -> None:
    with op.batch_alter_table('users') as batch_op:
        batch_op.drop_index('ix_users_clerk_user_id')
        batch_op.drop_column('clerk_user_id')
        batch_op.alter_column('password_hash', existing_type=sa.String(length=255), nullable=False)

    # Recreate pricing tables if downgraded
    op.create_table(
        'plans',
        sa.Column('id', sa.Integer(), primary_key=True, index=True),
        sa.Column('code', sa.String(length=50), nullable=False, unique=True, index=True),
        sa.Column('name', sa.String(length=100), nullable=False),
        sa.Column('price_inr', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('annual_price_inr', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('interval', sa.String(length=20), nullable=False, server_default='month'),
        sa.Column('limits_json', sa.JSON(), nullable=False),
        sa.Column('created_at', sa.DateTime(), nullable=True, default=datetime.utcnow),
        sa.Column('updated_at', sa.DateTime(), nullable=True, default=datetime.utcnow),
    )

    op.create_table(
        'subscriptions',
        sa.Column('id', sa.Integer(), primary_key=True, index=True),
        sa.Column('user_id', sa.Integer(), sa.ForeignKey('users.id', ondelete='CASCADE'), nullable=False, index=True),
        sa.Column('workspace_id', sa.Integer(), sa.ForeignKey('workspaces.id', ondelete='CASCADE'), nullable=True, index=True),
        sa.Column('plan_id', sa.Integer(), sa.ForeignKey('plans.id', ondelete='RESTRICT'), nullable=False, index=True),
        sa.Column('status', sa.String(length=50), nullable=False, server_default='active'),
        sa.Column('razorpay_customer_id', sa.String(length=100), nullable=True),
        sa.Column('razorpay_subscription_id', sa.String(length=100), nullable=True, unique=True, index=True),
        sa.Column('current_period_start', sa.DateTime(), nullable=True),
        sa.Column('current_period_end', sa.DateTime(), nullable=True),
        sa.Column('cancel_at_period_end', sa.Boolean(), nullable=False, server_default=sa.text('false')),
        sa.Column('created_at', sa.DateTime(), nullable=True, default=datetime.utcnow),
        sa.Column('updated_at', sa.DateTime(), nullable=True, default=datetime.utcnow),
    )

    op.create_table(
        'usage_counters',
        sa.Column('id', sa.Integer(), primary_key=True, index=True),
        sa.Column('user_id', sa.Integer(), sa.ForeignKey('users.id', ondelete='CASCADE'), nullable=False, index=True),
        sa.Column('period_start', sa.DateTime(), nullable=False),
        sa.Column('period_end', sa.DateTime(), nullable=False),
        sa.Column('ai_generations_count', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('exports_count', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('created_at', sa.DateTime(), nullable=True, default=datetime.utcnow),
        sa.Column('updated_at', sa.DateTime(), nullable=True, default=datetime.utcnow),
    )
