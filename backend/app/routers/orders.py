from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select, func
from sqlalchemy.orm import Session, selectinload

from sqlalchemy.exc import SQLAlchemyError

from app.db.session import get_db

from app.models.order import Order
from app.models.user import User

from app.schemas.order import OrderResponse

from decimal import Decimal

from app.models.product import Product
from app.schemas.order import OrderCreate

from app.models.order_item import OrderItem

from app.models.order_status_history import OrderStatusHistory

from app.schemas.order_status_history import (
    OrderStatusHistoryCreate,
    OrderStatusHistoryResponse,
)

from datetime import datetime, timezone

from app.models.promotion import Promotion
from app.models.promotion_usage import PromotionUsage


router = APIRouter(
    prefix="/orders",
    tags=["Orders"],
)

@router.get("/", response_model=list[OrderResponse])
def get_orders(
    user_id: int,
    db: Session = Depends(get_db),
):
    # !!! SECURITY TODO !!!
    # TEMPORARY DEVELOPMENT ONLY.
    # user_id is supplied by the client and is NOT authenticated.
    # REPLACE WITH JWT-based user identification before production.

    user = db.get(User, user_id)

    if user is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found",
        )

    statement = (
        select(Order)
        .options(selectinload(Order.items))
        .where(Order.user_id == user_id)
        .order_by(Order.created_at.desc())
    )

    orders = db.scalars(statement).all()

    return orders


@router.get("/{order_id}", response_model=OrderResponse)
def get_order(
    order_id: int,
    user_id: int,
    db: Session = Depends(get_db),
):
    # !!! SECURITY TODO !!!
    # TEMPORARY DEVELOPMENT ONLY.
    # user_id is supplied by the client and is NOT authenticated.
    # REPLACE WITH JWT-based user identification before production.

    statement = (
        select(Order)
        .options(selectinload(Order.items))
        .where(
            Order.id == order_id,
            Order.user_id == user_id,
        )
    )

    order = db.scalar(statement)

    if order is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Order not found",
        )

    return order


@router.post("/", response_model=OrderResponse, status_code=status.HTTP_201_CREATED)
def create_order(
    order_data: OrderCreate,
    user_id: int,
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

    # Check for duplicate products
    product_ids = [item.product_id for item in order_data.items]

    if len(product_ids) != len(set(product_ids)):
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail="Duplicate products are not allowed",
        )

    # Fetch all requested products
    statement = select(Product).where(Product.id.in_(product_ids))
    products = db.scalars(statement).all()

    products_by_id = {product.id: product for product in products}

    # Check whether all products exist
    for product_id in product_ids:
        if product_id not in products_by_id:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Product with id {product_id} not found",
            )

    # Check product availability
    for product in products:
        if not product.is_available:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail=f"Product '{product.name}' is not available",
            )

    # Calculate order items and total amount
    order_items = []
    total_amount = Decimal("0.00")

    for item in order_data.items:
        product = products_by_id[item.product_id]

        unit_price = product.price
        subtotal = unit_price * item.quantity

        total_amount += subtotal

        order_items.append(
            {
                "product_id": product.id,
                "quantity": item.quantity,
                "unit_price": unit_price,
                "subtotal": subtotal,
            }
        )

    # Validate promotion code
    promotion = None
    discount_amount = Decimal("0.00")

    if order_data.promotion_code is not None:
        # Lock promotion row to prevent concurrent usage limit violations
        statement = (
            select(Promotion)
            .where(Promotion.code == order_data.promotion_code)
            .with_for_update()
        )

        promotion = db.scalar(statement)

        if promotion is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Promotion code not found",
            )

        # Check whether promotion is active
        if not promotion.is_active:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="Promotion is not active",
            )

        # Check promotion start and expiration dates
        now = datetime.now(timezone.utc)

        if promotion.starts_at is not None and now < promotion.starts_at:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="Promotion has not started yet",
            )

        if promotion.expires_at is not None and now >= promotion.expires_at:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="Promotion has expired",
            )

        # Check minimum order amount
        if total_amount < promotion.min_order_amount:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="Order amount is below the promotion minimum",
            )

        # Check usage limit
        if promotion.usage_limit is not None:
            statement = (
                select(func.count(PromotionUsage.id))
                .where(PromotionUsage.promotion_id == promotion.id)
            )

            usage_count = db.scalar(statement)

            if usage_count >= promotion.usage_limit:
                raise HTTPException(
                    status_code=status.HTTP_409_CONFLICT,
                    detail="Promotion usage limit has been reached",
                )

        # Calculate discount
        if promotion.discount_type == "percentage":
            discount_amount = (
                total_amount * promotion.discount_value / Decimal("100")
            )
        else:
            discount_amount = promotion.discount_value

        # Round discount to two decimal places
        discount_amount = discount_amount.quantize(Decimal("0.01"))

        # Discount cannot exceed order amount
        discount_amount = min(discount_amount, total_amount)

        # Calculate final order amount
        total_amount -= discount_amount

    # Create order
    new_order = Order(
        user_id=user_id,
        total_amount=total_amount,
        delivery_city=order_data.delivery_city,
        delivery_street=order_data.delivery_street,
        delivery_building=order_data.delivery_building,
        delivery_apartment=order_data.delivery_apartment,
        delivery_entrance=order_data.delivery_entrance,
        delivery_floor=order_data.delivery_floor,
        delivery_comment=order_data.delivery_comment,
        payment_method=order_data.payment_method,
    )

    try:
        db.add(new_order)
        db.flush()

        # Create order items
        db_order_items = []

        for item_data in order_items:
            db_order_item = OrderItem(
                order_id=new_order.id,
                product_id=item_data["product_id"],
                quantity=item_data["quantity"],
                unit_price=item_data["unit_price"],
                subtotal=item_data["subtotal"],
            )

            db_order_items.append(db_order_item)

        db.add_all(db_order_items)

        # Create initial order status history entry
        initial_history = OrderStatusHistory(
            order_id=new_order.id,
            status="pending",
            changed_by=None,
            comment="Order created",
        )

        db.add(initial_history)

        # Create promotion usage record
        if promotion is not None:
            promotion_usage = PromotionUsage(
                promotion_id=promotion.id,
                order_id=new_order.id,
                discount_amount=discount_amount,
            )

            db.add(promotion_usage)

        # Save order, order items, status history and promotion usage
        db.commit()

    except SQLAlchemyError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to create order",
        )

    # Load order with its items
    statement = (
        select(Order)
        .options(selectinload(Order.items))
        .where(Order.id == new_order.id)
    )

    created_order = db.scalar(statement)

    return created_order


@router.get(
    "/{order_id}/status-history",
    response_model=list[OrderStatusHistoryResponse],
)
def get_order_status_history(
    order_id: int,
    db: Session = Depends(get_db),
):
    # Check whether order exists
    order = db.get(Order, order_id)

    if order is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Order not found",
        )

    statement = (
        select(OrderStatusHistory)
        .where(OrderStatusHistory.order_id == order_id)
        .order_by(OrderStatusHistory.created_at.asc())
    )

    history = db.scalars(statement).all()

    return history


@router.post(
    "/{order_id}/status",
    response_model=OrderStatusHistoryResponse,
    status_code=status.HTTP_201_CREATED,
)
def update_order_status(
    order_id: int,
    changed_by: int,
    status_data: OrderStatusHistoryCreate,
    db: Session = Depends(get_db),
):
    # !!! SECURITY TODO !!!
    # TEMPORARY DEVELOPMENT ONLY.
    # changed_by is supplied by the client and is NOT authenticated.
    # REPLACE WITH JWT-based user identification before production.

    # Check whether order exists
    order = db.get(Order, order_id)

    if order is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Order not found",
        )

    # Check whether user exists
    user = db.get(User, changed_by)

    if user is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found",
        )

    # Check user permissions
    if not user.is_active or user.role not in ("staff", "admin"):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="User is not allowed to change order status",
        )

    # Check whether status is different
    if order.status == status_data.status:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Order already has this status",
        )

    # Define allowed status transitions
    allowed_transitions = {
        "pending": ["accepted", "cancelled"],
        "accepted": ["preparing", "cancelled"],
        "preparing": ["ready", "cancelled"],
        "ready": ["delivering", "cancelled"],
        "delivering": ["delivered"],
        "delivered": [],
        "cancelled": [],
    }

    if status_data.status not in allowed_transitions[order.status]:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"Cannot change status from '{order.status}' to '{status_data.status}'",
        )

    # Update order and create history record
    try:
        order.status = status_data.status

        history_entry = OrderStatusHistory(
            order_id=order.id,
            status=status_data.status,
            changed_by=changed_by,
            comment=status_data.comment,
        )

        db.add(history_entry)

        db.commit()
        db.refresh(history_entry)

    except SQLAlchemyError:
        db.rollback()

        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to update order status",
        )

    return history_entry
