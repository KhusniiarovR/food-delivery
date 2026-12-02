from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.db.session import get_db

from app.models.address import Address
from app.models.user import User

from app.schemas.address import (
    AddressCreate,
    AddressUpdate,
    AddressResponse,
)


router = APIRouter(
    prefix="/addresses",
    tags=["Addresses"],
)

@router.get("/", response_model=list[AddressResponse])
def get_addresses(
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
        select(Address)
        .where(Address.user_id == user_id)
        .order_by(Address.id)
    )

    addresses = db.scalars(statement).all()

    return addresses


@router.get("/{address_id}", response_model=AddressResponse)
def get_address(
    address_id: int,
    user_id: int,
    db: Session = Depends(get_db),
):
    # !!! SECURITY TODO !!!
    # TEMPORARY DEVELOPMENT ONLY.
    # user_id is supplied by the client and is NOT authenticated.
    # REPLACE WITH JWT-based user identification before production.

    address = db.get(Address, address_id)

    if address is None or address.user_id != user_id:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Address not found",
        )

    return address


@router.post(
    "/",
    response_model=AddressResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_address(
    address_data: AddressCreate,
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

    address = Address(
        user_id=user_id,
        **address_data.model_dump(),
    )

    db.add(address)
    db.commit()
    db.refresh(address)

    return address


@router.patch("/{address_id}", response_model=AddressResponse)
def update_address(
    address_id: int,
    address_data: AddressUpdate,
    user_id: int,
    db: Session = Depends(get_db),
):
    # !!! SECURITY TODO !!!
    # TEMPORARY DEVELOPMENT ONLY.
    # user_id is supplied by the client and is NOT authenticated.
    # REPLACE WITH JWT-based user identification before production.

    address = db.get(Address, address_id)

    if address is None or address.user_id != user_id:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Address not found",
        )

    update_data = address_data.model_dump(exclude_unset=True)

    for field in ("city", "street", "building"):
        if field in update_data and update_data[field] is None:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
                detail=f"{field} cannot be null",
            )

    for field, value in update_data.items():
        setattr(address, field, value)

    db.commit()
    db.refresh(address)

    return address


@router.delete(
    "/{address_id}",
    status_code=status.HTTP_204_NO_CONTENT,
)
def delete_address(
    address_id: int,
    user_id: int,
    db: Session = Depends(get_db),
):
    # !!! SECURITY TODO !!!
    # TEMPORARY DEVELOPMENT ONLY.
    # user_id is supplied by the client and is NOT authenticated.
    # REPLACE WITH JWT-based user identification before production.

    address = db.get(Address, address_id)

    if address is None or address.user_id != user_id:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Address not found",
        )

    db.delete(address)
    db.commit()

    return None
