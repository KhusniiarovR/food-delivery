from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.db.session import get_db

from app.models.promotion_usage import PromotionUsage
from app.models.promotion import Promotion

from app.schemas.promotion_usage import PromotionUsageResponse

from app.core.dependencies import get_current_user
from app.models.user import User
from app.models.order import Order

from sqlalchemy.exc import SQLAlchemyError


router = APIRouter(
    prefix="/promotion-usages",
    tags=["Promotion Usages"],
)


@router.get(
    "/",
    response_model=list[PromotionUsageResponse],
)
def get_promotion_usages(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    statement = select(PromotionUsage)

    if current_user.role == "customer":
        statement = (
            statement
            .join(Order)
            .where(Order.user_id == current_user.id)
        )

    statement = statement.order_by(PromotionUsage.id.asc())

    try:
        usages = db.scalars(statement).all()

    except SQLAlchemyError:
        db.rollback()

        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to retrieve promotion usages",
        )

    return usages


@router.get(
    "/{usage_id}",
    response_model=PromotionUsageResponse,
)
def get_promotion_usage(
    usage_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    statement = (
        select(PromotionUsage)
        .join(Order)
        .where(PromotionUsage.id == usage_id)
    )

    if current_user.role == "customer":
        statement = statement.where(Order.user_id == current_user.id)

    try:
        usage = db.scalar(statement)

    except SQLAlchemyError:
        db.rollback()

        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to retrieve promotion usage",
        )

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
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    try:
        promotion = db.get(Promotion, promotion_id)

    except SQLAlchemyError:
        db.rollback()

        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to retrieve promotion",
        )

    if promotion is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Promotion not found",
        )

    statement = (
        select(PromotionUsage)
        .where(PromotionUsage.promotion_id == promotion_id)
    )

    if current_user.role == "customer":
        statement = (
            statement
            .join(Order)
            .where(Order.user_id == current_user.id)
        )

    statement = statement.order_by(PromotionUsage.id.asc())

    try:
        usages = db.scalars(statement).all()

    except SQLAlchemyError:
        db.rollback()

        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to retrieve promotion usages",
        )

    return usages
