
from datetime import datetime
from decimal import Decimal

from sqlalchemy import (
    BigInteger,
    CheckConstraint,
    DateTime,
    ForeignKey,
    Identity,
    Numeric,
    UniqueConstraint,
    text,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base


class PromotionUsage(Base):
    __tablename__ = "promotion_usages"

    __table_args__ = (
        UniqueConstraint(
            "order_id",
            name="promotion_usages_order_id_key",
        ),
        CheckConstraint(
            "discount_amount > 0",
            name="promotion_usages_discount_amount_check",
        ),
    )

    id: Mapped[int] = mapped_column(
        BigInteger,
        Identity(always=True),
        primary_key=True,
    )

    promotion_id: Mapped[int] = mapped_column(
        BigInteger,
        ForeignKey("promotions.id"),
        nullable=False,
    )

    order_id: Mapped[int] = mapped_column(
        BigInteger,
        ForeignKey("orders.id"),
        nullable=False,
    )

    discount_amount: Mapped[Decimal] = mapped_column(
        Numeric(10, 2),
        nullable=False,
    )

    used_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        server_default=text("CURRENT_TIMESTAMP"),
    )
    
    promotion: Mapped["Promotion"] = relationship(
        back_populates="usages",
    )

    order: Mapped["Order"] = relationship(
        back_populates="promotion_usage",
    )
