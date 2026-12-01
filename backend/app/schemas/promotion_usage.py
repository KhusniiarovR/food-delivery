from decimal import Decimal

from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field

class PromotionUsageCreate(BaseModel):
    promotion_id: int = Field(gt=0)
    discount_amount: Decimal = Field(
        gt=0,
        max_digits=10,
        decimal_places=2,
    )


class PromotionUsageResponse(BaseModel):
    id: int
    promotion_id: int
    order_id: int
    discount_amount: Decimal
    used_at: datetime

    model_config = ConfigDict(from_attributes=True)
