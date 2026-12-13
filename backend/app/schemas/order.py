from datetime import datetime
from decimal import Decimal
from typing import Literal

from pydantic import AliasPath, BaseModel, ConfigDict, Field, field_validator, computed_field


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

    @field_validator("promotion_code")
    @classmethod
    def normalize_promotion_code(cls, value: str | None) -> str | None:
        if value is None:
            return None

        return value.strip().upper()


class OrderItemCreate(BaseModel):
    product_id: int = Field(gt=0)
    quantity: int = Field(gt=0)


class OrderItemResponse(BaseModel):
    id: int
    product_id: int
    product_name: str = Field(
        validation_alias=AliasPath("product", "name")
    )
    quantity: int
    unit_price: Decimal
    subtotal: Decimal

    model_config = ConfigDict(from_attributes=True)


class OrderPromotionResponse(BaseModel):
    code: str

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

    discount: Decimal = Field(
        default=Decimal("0"),
        validation_alias=AliasPath(
            "promotion_usage",
            "discount_amount",
        ),
    )

    promotion: OrderPromotionResponse | None = Field(
        default=None,
        validation_alias=AliasPath(
            "promotion_usage",
            "promotion",
        ),
    )

    @computed_field
    @property
    def subtotal(self) -> Decimal:
        return sum(
            (item.subtotal for item in self.items),
            start=Decimal("0"),
        )

    model_config = ConfigDict(from_attributes=True)
