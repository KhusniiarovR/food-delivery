
from datetime import datetime

from sqlalchemy import (
    BigInteger,
    CheckConstraint,
    DateTime,
    ForeignKey,
    Identity,
    String,
    Text,
    text,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base


class OrderStatusHistory(Base):
    __tablename__ = "order_status_history"

    __table_args__ = (
        CheckConstraint(
            "status IN ('pending', 'accepted', 'preparing', "
            "'ready', 'delivering', 'delivered', 'cancelled')",
            name="order_status_history_status_check",
        ),
    )

    id: Mapped[int] = mapped_column(
        BigInteger,
        Identity(always=True),
        primary_key=True,
    )

    order_id: Mapped[int] = mapped_column(
        BigInteger,
        ForeignKey("orders.id"),
        nullable=False,
    )

    status: Mapped[str] = mapped_column(
        String(30),
        nullable=False,
    )

    changed_by: Mapped[int | None] = mapped_column(
        BigInteger,
        ForeignKey("users.id"),
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        server_default=text("CURRENT_TIMESTAMP"),
    )

    comment: Mapped[str | None] = mapped_column(Text)

    order: Mapped["Order"] = relationship(
        back_populates="status_history",
    )

    changed_by_user: Mapped["User | None"] = relationship(
        back_populates="status_changes",
    )
