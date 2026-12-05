
from datetime import datetime
from decimal import Decimal

from sqlalchemy import (
    BigInteger,
    Boolean,
    CheckConstraint,
    DateTime,
    Identity,
    Integer,
    Numeric,
    String,
    Text,
    text,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base


class Promotion(Base):
    __tablename__ = "promotions"

    __table_args__ = (
        CheckConstraint(
            "discount_type IN ('percentage', 'fixed')",
            name="promotions_discount_type_check",
        ),
        CheckConstraint(
            "discount_value > 0 AND "
            "(discount_type = 'fixed' OR discount_value <= 100)",
            name="promotions_check",
        ),
        CheckConstraint(
            "min_order_amount >= 0",
            name="promotions_min_order_amount_check",
        ),
        CheckConstraint(
            "usage_limit IS NULL OR usage_limit > 0",
            name="promotions_usage_limit_check",
        ),
        CheckConstraint(
            "starts_at IS NULL OR expires_at IS NULL OR expires_at > starts_at",
            name="promotions_dates_check",
        ),
    )

    id: Mapped[int] = mapped_column(
        BigInteger,
        Identity(always=True),
        primary_key=True,
    )

    code: Mapped[str] = mapped_column(
        String(50),
        nullable=False,
        unique=True,
    )

    description: Mapped[str | None] = mapped_column(Text)

    discount_type: Mapped[str] = mapped_column(
        String(20),
        nullable=False,
    )

    discount_value: Mapped[Decimal] = mapped_column(
        Numeric(10, 2),
        nullable=False,
    )

    min_order_amount: Mapped[Decimal] = mapped_column(
        Numeric(10, 2),
        nullable=False,
        server_default=text("0"),
    )

    starts_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True),
    )

    expires_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True),
    )

    usage_limit: Mapped[int | None] = mapped_column(Integer)

    is_active: Mapped[bool] = mapped_column(
        Boolean,
        nullable=False,
        server_default=text("true"),
    )

    usages: Mapped[list["PromotionUsage"]] = relationship(
        back_populates="promotion",
    )
