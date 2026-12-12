"""add default flag to addresses

Revision ID: 472f58fb5b4a
Revises: 8f8205cb2d1a
Create Date: 2026-12-12 16:03:20.223411

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = '472f58fb5b4a'
down_revision: Union[str, Sequence[str], None] = '8f8205cb2d1a'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column(
        "addresses",
        sa.Column(
            "is_default",
            sa.Boolean(),
            nullable=False,
            server_default=sa.false(),
        ),
    )


def downgrade() -> None:
    op.drop_column("addresses", "is_default")
