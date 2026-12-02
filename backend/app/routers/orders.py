from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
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

        # Save order and order items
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
