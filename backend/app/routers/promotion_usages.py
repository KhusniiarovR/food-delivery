from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.db.session import get_db

from app.models.promotion_usage import PromotionUsage
from app.models.promotion import Promotion

from app.schemas.promotion_usage import PromotionUsageResponse


router = APIRouter(
    prefix="/promotion-usages",
    tags=["Promotion Usages"],
)

@router.get(
    "/",
    response_model=list[PromotionUsageResponse],
)


def get_promotion_usages(
    db: Session = Depends(get_db),
):
    statement = (
        select(PromotionUsage)
        .order_by(PromotionUsage.id.asc())
    )

    usages = db.scalars(statement).all()

    return usages


@router.get(
    "/{usage_id}",
    response_model=PromotionUsageResponse,
)
def get_promotion_usage(
    usage_id: int,
    db: Session = Depends(get_db),
):
    usage = db.get(PromotionUsage, usage_id)

    if usage is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Promotion usage not found",
        )

    return usage


@router.get(
    "/promotion/{promotion_id}",
    response_model=list[PromotionUsageResponse],
)
def get_promotion_usages_by_promotion(
    promotion_id: int,
    db: Session = Depends(get_db),
):
    promotion = db.get(Promotion, promotion_id)

    if promotion is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Promotion not found",
        )

    statement = (
        select(PromotionUsage)
        .where(PromotionUsage.promotion_id == promotion_id)
        .order_by(PromotionUsage.id.asc())
    )

    usages = db.scalars(statement).all()

    return usages
