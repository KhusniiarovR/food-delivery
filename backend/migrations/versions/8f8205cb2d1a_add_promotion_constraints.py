"""add promotion constraints

Revision ID: 8f8205cb2d1a
Revises: dffa30669439
Create Date: 2026-12-05 15:33:30.040996

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = '8f8205cb2d1a'
down_revision: Union[str, Sequence[str], None] = 'dffa30669439'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_check_constraint(
        "promotions_min_order_amount_check",
        "promotions",
        "min_order_amount >= 0",
    )

    op.create_check_constraint(
        "promotions_usage_limit_check",
        "promotions",
        "usage_limit IS NULL OR usage_limit > 0",
    )

    op.create_check_constraint(
        "promotions_dates_check",
        "promotions",
        "starts_at IS NULL OR expires_at IS NULL OR expires_at > starts_at",
    )


def downgrade() -> None:
    op.drop_constraint(
        "promotions_dates_check",
        "promotions",
        type_="check",
    )

    op.drop_constraint(
        "promotions_usage_limit_check",
        "promotions",
        type_="check",
    )

    op.drop_constraint(
        "promotions_min_order_amount_check",
        "promotions",
        type_="check",
    )
