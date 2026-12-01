from typing import Literal

from pydantic import BaseModel, Field

from datetime import datetime
from pydantic import ConfigDict


OrderStatus = Literal[
    "pending",
    "accepted",
    "preparing",
    "ready",
    "delivering",
    "delivered",
    "cancelled",
]


class OrderStatusHistoryCreate(BaseModel):
    status: OrderStatus
    comment: str | None = None


class OrderStatusHistoryResponse(BaseModel):
    id: int
    status: OrderStatus
    changed_by: int | None
    created_at: datetime
    comment: str | None

    model_config = ConfigDict(from_attributes=True)
