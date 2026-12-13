from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.db.session import get_db

from app.models.review import Review
from app.models.order import Order

from app.schemas.review import ReviewResponse, ReviewCreate, ReviewUpdate

from sqlalchemy.exc import IntegrityError, SQLAlchemyError

from app.models.user import User

from app.core.dependencies import get_current_user, require_roles


router = APIRouter(
    prefix="/reviews",
    tags=["Reviews"],
)


@router.get("/", response_model=list[ReviewResponse])
def get_reviews(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    statement = (
        select(Review)
        .join(Order, Review.order_id == Order.id)
        .order_by(Review.created_at.desc())
    )

    if current_user.role == "customer":
        statement = statement.where(Order.user_id == current_user.id)
    elif current_user.role not in ("staff", "admin"):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Not enough permissions",
        )

    reviews = db.scalars(statement).all()

    return reviews


@router.get("/{review_id}", response_model=ReviewResponse)
def get_review(
    review_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    statement = (
        select(Review)
        .join(Order, Review.order_id == Order.id)
        .where(Review.id == review_id)
    )

    if current_user.role == "customer":
        statement = statement.where(Order.user_id == current_user.id)
    elif current_user.role not in ("staff", "admin"):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Not enough permissions",
        )

    review = db.scalar(statement)

    if review is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Review not found",
        )

    return review


@router.post(
    "/",
    response_model=ReviewResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_review(
    review_data: ReviewCreate,
    order_id: int,
    current_user: User = Depends(require_roles("customer")),
    db: Session = Depends(get_db),
):
    try:
        order = db.get(Order, order_id)
    except SQLAlchemyError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to retrieve order",
        )

    if order is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Order not found",
        )

    # Check order ownership
    if order.user_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Order not found",
        )

    # Check whether order is delivered
    if order.status != "delivered":
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Review can only be created for delivered orders",
        )

    # Create review
    review = Review(
        order_id=order_id,
        rating=review_data.rating,
        comment=review_data.comment,
    )

    try:
        db.add(review)
        db.commit()
        db.refresh(review)

    except IntegrityError as exc:
        db.rollback()

        constraint_name = getattr(
            getattr(exc.orig, "diag", None),
            "constraint_name",
            None,
        )

        if constraint_name == "reviews_order_id_key":
            raise HTTPException(
                status_code=409,
                detail="Review for this order already exists",
            )

        raise HTTPException(
            status_code=500,
            detail="Database integrity error",
        )

    except SQLAlchemyError:
        db.rollback()

        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to create review",
        )

    return review


@router.patch("/{review_id}", response_model=ReviewResponse)
def update_review(
    review_id: int,
    review_data: ReviewUpdate,
    current_user: User = Depends(require_roles("customer")),
    db: Session = Depends(get_db),
):
    try:
        review = db.scalar(
            select(Review)
            .join(Order, Review.order_id == Order.id)
            .where(
                Review.id == review_id,
                Order.user_id == current_user.id,
            )
        )
    except SQLAlchemyError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to retrieve review",
        )

    if review is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Review not found",
        )

    update_data = review_data.model_dump(exclude_unset=True)

    if not update_data:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail="No fields provided for update",
        )

    if "rating" in update_data and update_data["rating"] is None:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail="Rating cannot be null",
        )

    for field, value in update_data.items():
        setattr(review, field, value)

    try:
        db.commit()
        db.refresh(review)
    except SQLAlchemyError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to update review",
        )

    return review


@router.delete("/{review_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_review(
    review_id: int,
    current_user: User = Depends(require_roles("customer")),
    db: Session = Depends(get_db),
):
    try:
        review = db.scalar(
            select(Review)
            .join(Order, Review.order_id == Order.id)
            .where(
                Review.id == review_id,
                Order.user_id == current_user.id,
            )
        )
    except SQLAlchemyError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to retrieve review",
        )

    if review is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Review not found",
        )

    try:
        db.delete(review)
        db.commit()
    except SQLAlchemyError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to delete review",
        )

    return None
