
from datetime import datetime
from decimal import Decimal

from sqlalchemy import (
    BigInteger,
    CheckConstraint,
    DateTime,
    ForeignKey,
    Identity,
    Numeric,
    String,
    Text,
    text,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base


class Order(Base):
    __tablename__ = "orders"

    __table_args__ = (
        CheckConstraint(
            "status IN ('pending', 'accepted', 'preparing', "
            "'ready', 'delivering', 'delivered', 'cancelled')",
            name="orders_status_check",
        ),
        CheckConstraint(
            "payment_method IN ('cash', 'card')",
            name="orders_payment_method_check",
        ),
        CheckConstraint(
            "total_amount >= 0",
            name="orders_total_amount_check",
        ),
    )

    id: Mapped[int] = mapped_column(
        BigInteger,
        Identity(always=True),
        primary_key=True,
    )

    user_id: Mapped[int] = mapped_column(
        BigInteger,
        ForeignKey("users.id"),
        nullable=False,
    )

    status: Mapped[str] = mapped_column(
        String(30),
        nullable=False,
        server_default=text("'pending'"),
    )

    total_amount: Mapped[Decimal] = mapped_column(
        Numeric(10, 2),
        nullable=False,
    )

    delivery_city: Mapped[str] = mapped_column(String(100), nullable=False)
    delivery_street: Mapped[str] = mapped_column(String(100), nullable=False)
    delivery_building: Mapped[str] = mapped_column(String(100), nullable=False)

    delivery_apartment: Mapped[str | None] = mapped_column(String(100))
    delivery_entrance: Mapped[str | None] = mapped_column(String(100))
    delivery_floor: Mapped[str | None] = mapped_column(String(100))

    delivery_comment: Mapped[str | None] = mapped_column(Text)

    payment_method: Mapped[str] = mapped_column(
        String(20),
        nullable=False,
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        server_default=text("CURRENT_TIMESTAMP"),
    )

    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        server_default=text("CURRENT_TIMESTAMP"),
    )

    user: Mapped["User"] = relationship(
        back_populates="orders",
    )

    items: Mapped[list["OrderItem"]] = relationship(
        back_populates="order",
    )

    status_history: Mapped[list["OrderStatusHistory"]] = relationship(
        back_populates="order",
    )

    promotion_usage: Mapped["PromotionUsage | None"] = relationship(
        back_populates="order",
        uselist=False,
    )

    review: Mapped["Review | None"] = relationship(
        back_populates="order",
        uselist=False,
    )
