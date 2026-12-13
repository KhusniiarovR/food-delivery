from datetime import datetime
from decimal import Decimal
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator

DiscountType = Literal["percentage", "fixed"]


class PromotionCreate(BaseModel):
    code: str = Field(min_length=1, max_length=50)
    description: str | None = None

    discount_type: DiscountType
    discount_value: Decimal = Field(
        gt=0,
        max_digits=10,
        decimal_places=2,
    )

    min_order_amount: Decimal = Field(
        default=Decimal("0"),
        ge=0,
        max_digits=10,
        decimal_places=2,
    )

    starts_at: datetime | None = None
    expires_at: datetime | None = None

    usage_limit: int | None = Field(default=None, gt=0)

    @field_validator("code")
    @classmethod
    def normalize_code(cls, value: str) -> str:
        return value.strip().upper()

    @model_validator(mode="after")
    def validate_discount_value(self):
        if (
            self.discount_type == "percentage"
            and self.discount_value is not None
            and self.discount_value > 100
        ):
            raise ValueError("Percentage discount cannot exceed 100")

        return self


class PromotionUpdate(BaseModel):
    code: str | None = Field(
        default=None,
        min_length=1,
        max_length=50,
    )
    description: str | None = None

    discount_type: DiscountType | None = None
    discount_value: Decimal | None = Field(
        default=None,
        gt=0,
        max_digits=10,
        decimal_places=2,
    )

    min_order_amount: Decimal | None = Field(
        default=None,
        ge=0,
        max_digits=10,
        decimal_places=2,
    )

    starts_at: datetime | None = None
    expires_at: datetime | None = None

    usage_limit: int | None = Field(default=None, gt=0)
    is_active: bool | None = None

    @field_validator("code")
    @classmethod
    def normalize_code(cls, value: str | None) -> str | None:
        if value is None:
            return None

        return value.strip().upper()

    @model_validator(mode="after")
    def validate_discount_value(self):
        if (
            self.discount_type == "percentage"
            and self.discount_value is not None
            and self.discount_value > 100
        ):
            raise ValueError("Percentage discount cannot exceed 100")

        return self


class PromotionResponse(BaseModel):
    id: int
    code: str
    description: str | None
    discount_type: DiscountType
    discount_value: Decimal
    min_order_amount: Decimal
    starts_at: datetime | None
    expires_at: datetime | None
    usage_limit: int | None
    is_active: bool

    model_config = ConfigDict(from_attributes=True)
