from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.db.session import get_db

from app.models.review import Review
from app.models.order import Order

from app.schemas.review import ReviewResponse, ReviewCreate, ReviewUpdate

from sqlalchemy.exc import IntegrityError, SQLAlchemyError

from app.models.user import User


router = APIRouter(
    prefix="/reviews",
    tags=["Reviews"],
)


@router.get("/", response_model=list[ReviewResponse])
def get_reviews(
    db: Session = Depends(get_db),
):
    statement = (
        select(Review)
        .order_by(Review.created_at.desc())
    )

    reviews = db.scalars(statement).all()

    return reviews


@router.get("/{review_id}", response_model=ReviewResponse)
def get_review(
    review_id: int,
    db: Session = Depends(get_db),
):
    review = db.get(Review, review_id)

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
    user_id: int,
    order_id: int,
    db: Session = Depends(get_db),
):
    # !!! SECURITY TODO !!!
    # TEMPORARY DEVELOPMENT ONLY.
    # user_id is supplied by the client and is NOT authenticated.
    # REPLACE WITH JWT-based user identification before production.

    # Check whether user exists
    user = db.get(User, user_id)

    if user is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found",
        )

    # Check user permissions
    if not user.is_active or user.role != "customer":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="User is not allowed to create reviews",
        )

    # Check whether order exists
    order = db.get(Order, order_id)

    if order is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Order not found",
        )

    # Check order ownership
    if order.user_id != user_id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Order does not belong to this user",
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

        if getattr(exc.orig, "sqlstate", None) == "23505":
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="Review for this order already exists",
            )

        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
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
    user_id: int,
    db: Session = Depends(get_db),
):
    # SECURITY TODO: user_id is client-supplied; replace with JWT.

    user = db.get(User, user_id)

    if user is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found",
        )

    if not user.is_active or user.role != "customer":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="User is not allowed to update reviews",
        )

    review = db.scalar(
        select(Review)
        .join(Order, Review.order_id == Order.id)
        .where(
            Review.id == review_id,
            Order.user_id == user_id,
        )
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
    user_id: int,
    db: Session = Depends(get_db),
):
    # SECURITY TODO: user_id is client-supplied; replace with JWT.

    user = db.get(User, user_id)

    if user is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found",
        )

    if not user.is_active or user.role != "customer":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="User is not allowed to delete reviews",
        )

    review = db.scalar(
        select(Review)
        .join(Order, Review.order_id == Order.id)
        .where(
            Review.id == review_id,
            Order.user_id == user_id,
        )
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
