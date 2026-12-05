from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.models.promotion import Promotion

from sqlalchemy.exc import IntegrityError, SQLAlchemyError

from app.schemas.promotion import PromotionCreate, PromotionResponse, PromotionUpdate

from app.core.dependencies import get_current_user, require_roles
from app.models.user import User


router = APIRouter(
    prefix="/promotions",
    tags=["Promotions"],
)


@router.get("/", response_model=list[PromotionResponse])
def get_promotions(
    active_only: bool | None = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    statement = select(Promotion)

    if current_user.role == "customer":
        statement = statement.where(Promotion.is_active.is_(True))

    elif active_only is not None:
        statement = statement.where(Promotion.is_active == active_only)

    statement = statement.order_by(Promotion.id.asc())

    try:
        promotions = db.scalars(statement).all()

    except SQLAlchemyError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to retrieve promotions",
        )

    return promotions


@router.get(
    "/{promotion_id}",
    response_model=PromotionResponse,
)
def get_promotion(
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

    if current_user.role == "customer" and not promotion.is_active:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Promotion not found",
        )

    return promotion


@router.post(
    "/",
    response_model=PromotionResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_promotion(
    promotion_data: PromotionCreate,
    current_user: User = Depends(require_roles("staff", "admin")),
    db: Session = Depends(get_db),
):
    # Check whether promotion code already exists
    try:
        statement = select(Promotion).where(
            Promotion.code == promotion_data.code
        )

        existing_promotion = db.scalar(statement)

    except SQLAlchemyError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to retrieve promotion",
        )

    if existing_promotion is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Promotion code already exists",
        )

    # Validate promotion dates
    if (
        promotion_data.starts_at is not None
        and promotion_data.expires_at is not None
        and promotion_data.expires_at <= promotion_data.starts_at
    ):
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail="Expiration date must be later than start date",
        )

    new_promotion = Promotion(
        **promotion_data.model_dump()
    )

    try:
        db.add(new_promotion)
        db.commit()
        db.refresh(new_promotion)

    except IntegrityError as exc:
        db.rollback()

        constraint_name = getattr(
            getattr(exc.orig, "diag", None),
            "constraint_name",
            None,
        )

        if constraint_name == "promotions_code_key":
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="Promotion code already exists",
            )

        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Database integrity error",
        )

    except SQLAlchemyError:
        db.rollback()

        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to create promotion",
        )

    return new_promotion


@router.patch(
    "/{promotion_id}",
    response_model=PromotionResponse,
)
def update_promotion(
    promotion_id: int,
    promotion_data: PromotionUpdate,
    current_user: User = Depends(require_roles("staff", "admin")),
    db: Session = Depends(get_db),
):
    # Check whether promotion exists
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

    # Get only explicitly provided fields
    update_data = promotion_data.model_dump(exclude_unset=True)

    if not update_data:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No fields provided for update",
        )

    # Prevent NULL values for non-nullable fields
    nullable_fields = {
        "description",
        "starts_at",
        "expires_at",
        "usage_limit",
    }

    for field, value in update_data.items():
        if value is None and field not in nullable_fields:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
                detail=f"Field '{field}' cannot be null",
            )

    # Check discount value using updated and existing values
    new_discount_type = update_data.get(
        "discount_type",
        promotion.discount_type,
    )
    new_discount_value = update_data.get(
        "discount_value",
        promotion.discount_value,
    )

    if (
        new_discount_type == "percentage"
        and new_discount_value > 100
    ):
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail="Percentage discount cannot exceed 100",
        )

    # Check promotion dates
    new_starts_at = update_data.get(
        "starts_at",
        promotion.starts_at,
    )
    new_expires_at = update_data.get(
        "expires_at",
        promotion.expires_at,
    )

    if (
        new_starts_at is not None
        and new_expires_at is not None
        and new_expires_at <= new_starts_at
    ):
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail="Expiration date must be later than start date",
        )

    # Check whether new code is already used
    if (
        "code" in update_data
        and update_data["code"] != promotion.code
    ):
        try:
            statement = select(Promotion).where(
                Promotion.code == update_data["code"]
            )

            existing_promotion = db.scalar(statement)

        except SQLAlchemyError:
            db.rollback()
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Failed to retrieve promotion",
            )

        if existing_promotion is not None:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="Promotion code already exists",
            )

    # Apply updates
    for field, value in update_data.items():
        setattr(promotion, field, value)

    try:
        db.commit()
        db.refresh(promotion)

    except IntegrityError as exc:
        db.rollback()

        constraint_name = getattr(
            getattr(exc.orig, "diag", None),
            "constraint_name",
            None,
        )

        if constraint_name == "promotions_code_key":
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="Promotion code already exists",
            )

        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Database integrity error",
        )

    except SQLAlchemyError:
        db.rollback()

        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to update promotion",
        )

    return promotion

