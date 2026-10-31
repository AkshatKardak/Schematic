"""Add billing plans, subscriptions, usage counters, workspaces, memberships, and api keys

Revision ID: 0006
Revises: cc0b9c6e47ad
Create Date: 2026-10-19 12:00:00.000000+00:00

"""
from typing import Sequence, Union
import json
from datetime import datetime
from alembic import op
import sqlalchemy as sa

_SEEDED_PLANS = [
    {"code": "free", "name": "Free", "price_inr": 0, "annual_price_inr": 0, "interval": "month", "limits": {}},
    {"code": "solo", "name": "Solo", "price_inr": 299, "annual_price_inr": 2990, "interval": "month", "limits": {}},
    {"code": "pro", "name": "Pro", "price_inr": 699, "annual_price_inr": 6990, "interval": "month", "limits": {}},
    {"code": "team", "name": "Team", "price_inr": 1499, "annual_price_inr": 14990, "interval": "month", "limits": {}},
]

revision: str = '0006'
down_revision: Union[str, None] = 'cc0b9c6e47ad'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # 1. workspaces table
    op.create_table(
        'workspaces',
        sa.Column('id', sa.Integer(), primary_key=True, index=True),
        sa.Column('name', sa.String(length=100), nullable=False),
        sa.Column('slug', sa.String(length=120), nullable=False, unique=True, index=True),
        sa.Column('owner_id', sa.Integer(), sa.ForeignKey('users.id', ondelete='CASCADE'), nullable=False, index=True),
        sa.Column('created_at', sa.DateTime(), nullable=True, default=datetime.utcnow),
        sa.Column('updated_at', sa.DateTime(), nullable=True, default=datetime.utcnow),
    )

    # 2. memberships table
    op.create_table(
        'memberships',
        sa.Column('id', sa.Integer(), primary_key=True, index=True),
        sa.Column('workspace_id', sa.Integer(), sa.ForeignKey('workspaces.id', ondelete='CASCADE'), nullable=False, index=True),
        sa.Column('user_id', sa.Integer(), sa.ForeignKey('users.id', ondelete='CASCADE'), nullable=False, index=True),
        sa.Column('role', sa.String(length=20), nullable=False, server_default='editor'),
        sa.Column('created_at', sa.DateTime(), nullable=True, default=datetime.utcnow),
    )

    # 3. plans table
    plans_table = op.create_table(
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

    # 4. subscriptions table
    op.create_table(
        'subscriptions',
        sa.Column('id', sa.Integer(), primary_key=True, index=True),
        sa.Column('user_id', sa.Integer(), sa.ForeignKey('users.id', ondelete='CASCADE'), nullable=False, index=True),
        sa.Column('workspace_id', sa.Integer(), sa.ForeignKey('workspaces.id', ondelete='CASCADE'), nullable=True, index=True),
        sa.Column('plan_id', sa.Integer(), sa.ForeignKey('plans.id'), nullable=False, index=True),
        sa.Column('status', sa.String(length=50), nullable=False, server_default='active', index=True),
        sa.Column('razorpay_subscription_id', sa.String(length=100), nullable=True, unique=True, index=True),
        sa.Column('razorpay_payment_id', sa.String(length=100), nullable=True),
        sa.Column('razorpay_order_id', sa.String(length=100), nullable=True),
        sa.Column('billing_interval', sa.String(length=20), nullable=False, server_default='month'),
        sa.Column('current_period_start', sa.DateTime(), nullable=True),
        sa.Column('current_period_end', sa.DateTime(), nullable=True),
        sa.Column('cancel_at_period_end', sa.Boolean(), server_default=sa.text('false'), nullable=False),
        sa.Column('created_at', sa.DateTime(), nullable=True, default=datetime.utcnow),
        sa.Column('updated_at', sa.DateTime(), nullable=True, default=datetime.utcnow),
    )

    # 5. usage_counters table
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

    # 6. api_keys table
    op.create_table(
        'api_keys',
        sa.Column('id', sa.Integer(), primary_key=True, index=True),
        sa.Column('user_id', sa.Integer(), sa.ForeignKey('users.id', ondelete='CASCADE'), nullable=False, index=True),
        sa.Column('name', sa.String(length=100), nullable=False),
        sa.Column('prefix', sa.String(length=16), nullable=False, index=True),
        sa.Column('hashed_key', sa.String(length=255), nullable=False, index=True),
        sa.Column('scopes', sa.JSON(), nullable=False),
        sa.Column('last_used_at', sa.DateTime(), nullable=True),
        sa.Column('revoked_at', sa.DateTime(), nullable=True),
        sa.Column('created_at', sa.DateTime(), nullable=True, default=datetime.utcnow),
    )

    # Seed initial plans
    now = datetime.utcnow()
    initial_plans = [
        {
            "code": tier["code"],
            "name": tier["name"],
            "price_inr": tier["price_inr"],
            "annual_price_inr": tier["annual_price_inr"],
            "interval": tier["interval"],
            "limits_json": tier["limits"],
            "created_at": now,
            "updated_at": now,
        }
        for tier in _SEEDED_PLANS
    ]
    op.bulk_insert(plans_table, initial_plans)


def downgrade() -> None:
    op.drop_table('api_keys')
    op.drop_table('usage_counters')
    op.drop_table('subscriptions')
    op.drop_table('plans')
    op.drop_table('memberships')
    op.drop_table('workspaces')
