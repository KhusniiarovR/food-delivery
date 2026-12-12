from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from sqlalchemy.exc import IntegrityError, SQLAlchemyError

from sqlalchemy import select

from app.db.session import get_db

from app.models.category import Category
from app.schemas.category import CategoryCreate, CategoryUpdate, CategoryResponse

from app.core.dependencies import get_current_user, get_optional_current_user, require_roles
from app.models.user import User


router = APIRouter(
    prefix="/categories",
    tags=["Categories"],
)


@router.get("/", response_model=list[CategoryResponse])
def get_categories(
    active_only: bool | None = None,
    current_user: User | None = Depends(get_optional_current_user),
    db: Session = Depends(get_db),
):
    statement = select(Category)

    if current_user is None or current_user.role == "customer":
        statement = statement.where(Category.is_active == True)
    elif active_only is not None:
        statement = statement.where(Category.is_active == active_only)

    statement = statement.order_by(Category.display_order)

    categories = db.scalars(statement).all()

    return categories

@router.get("/{category_id}", response_model=CategoryResponse)
def get_category(
    category_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    category = db.get(Category, category_id)

    if category is None:
        raise HTTPException(
            status_code=404,
            detail="Category not found",
        )

    if current_user.role == "customer" and not category.is_active:
        raise HTTPException(
            status_code=404,
            detail="Category not found",
        )

    return category


@router.post("/", response_model=CategoryResponse, status_code=201)
def create_category(
    category_data: CategoryCreate,
    current_user: User = Depends(require_roles("staff", "admin")),
    db: Session = Depends(get_db),
):
    category = Category(**category_data.model_dump())

    db.add(category)

    try:
        db.commit()
        db.refresh(category)
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=409,
            detail="Category with this name already exists",
        )
    except SQLAlchemyError:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail="Database operation failed",
        )

    return category


@router.patch("/{category_id}", response_model=CategoryResponse)
def update_category(
    category_id: int,
    category_data: CategoryUpdate,
    current_user: User = Depends(require_roles("staff", "admin")),
    db: Session = Depends(get_db),
):
    category = db.get(Category, category_id)

    if category is None:
        raise HTTPException(
            status_code=404,
            detail="Category not found",
        )

    update_data = category_data.model_dump(exclude_unset=True)

    for field in ("name", "display_order", "is_active"):
        if field in update_data and update_data[field] is None:
            raise HTTPException(
                status_code=422,
                detail=f"{field} cannot be null",
            )

    for field, value in update_data.items():
        setattr(category, field, value)

    try:
        db.commit()
        db.refresh(category)
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=409,
            detail="Category with this name already exists",
        )
    except SQLAlchemyError:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail="Database operation failed",
        )

    return category

@router.delete("/{category_id}", status_code=204)
def delete_category(
    category_id: int,
    current_user: User = Depends(require_roles("staff", "admin")),
    db: Session = Depends(get_db),
):
    category = db.get(Category, category_id)

    if category is None:
        raise HTTPException(
            status_code=404,
            detail="Category not found",
        )

    if category.products:
        raise HTTPException(
            status_code=409,
            detail="Cannot delete category with existing products",
        )

    db.delete(category)

    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=409,
            detail="Cannot delete category with existing products",
        )
    except SQLAlchemyError:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail="Database operation failed",
        )

    return None
