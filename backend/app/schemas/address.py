from pydantic import BaseModel, ConfigDict, Field


class AddressCreate(BaseModel):
    label: str | None = Field(default=None, max_length=50)
    is_default: bool = False

    city: str = Field(min_length=1, max_length=50)
    street: str = Field(min_length=1, max_length=50)
    building: str = Field(min_length=1, max_length=50)

    apartment: str | None = Field(default=None, max_length=50)
    entrance: str | None = Field(default=None, max_length=50)
    floor: str | None = Field(default=None, max_length=50)

    comment: str | None = None


class AddressUpdate(BaseModel):
    label: str | None = Field(default=None, max_length=50)
    is_default: bool | None = None

    city: str | None = Field(default=None, min_length=1, max_length=50)
    street: str | None = Field(default=None, min_length=1, max_length=50)
    building: str | None = Field(default=None, min_length=1, max_length=50)

    apartment: str | None = Field(default=None, max_length=50)
    entrance: str | None = Field(default=None, max_length=50)
    floor: str | None = Field(default=None, max_length=50)

    comment: str | None = None


class AddressResponse(BaseModel):
    id: int
    label: str | None
    is_default: bool
    city: str
    street: str
    building: str
    apartment: str | None
    entrance: str | None
    floor: str | None
    comment: str | None

    model_config = ConfigDict(from_attributes=True)
