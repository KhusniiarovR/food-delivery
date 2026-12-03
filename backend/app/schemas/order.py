from datetime import datetime
from decimal import Decimal
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field


class OrderCreate(BaseModel):
    delivery_city: str = Field(min_length=1, max_length=100)
    delivery_street: str = Field(min_length=1, max_length=100)
    delivery_building: str = Field(min_length=1, max_length=100)

    delivery_apartment: str | None = None
    delivery_entrance: str | None = None
    delivery_floor: str | None = None
    delivery_comment: str | None = None

    payment_method: Literal["cash", "card"]

    promotion_code: str | None = Field(
        default=None,
        min_length=1,
        max_length=50,
    )

    items: list["OrderItemCreate"] = Field(min_length=1)


class OrderItemCreate(BaseModel):
    product_id: int = Field(gt=0)
    quantity: int = Field(gt=0)


class OrderItemResponse(BaseModel):
    id: int
    product_id: int
    quantity: int
    unit_price: Decimal
    subtotal: Decimal

    model_config = ConfigDict(from_attributes=True)


class OrderResponse(BaseModel):
    id: int
    status: str
    total_amount: Decimal

    delivery_city: str
    delivery_street: str
    delivery_building: str
    delivery_apartment: str | None
    delivery_entrance: str | None
    delivery_floor: str | None
    delivery_comment: str | None

    payment_method: str
    created_at: datetime

    items: list[OrderItemResponse]

    model_config = ConfigDict(from_attributes=True)
