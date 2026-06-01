from datetime import datetime

from pydantic import BaseModel, Field


class AdminUserRegister(BaseModel):
    login: str = Field(..., min_length=3, max_length=64)
    password: str = Field(..., min_length=8, max_length=128)


class AdminUserLogin(BaseModel):
    login: str = Field(..., min_length=1, max_length=64)
    password: str = Field(..., min_length=1, max_length=128)


class AdminUserPublic(BaseModel):
    id: int
    login: str
    created_at: datetime

    model_config = {"from_attributes": True}


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"


class RegistrationAvailableResponse(BaseModel):
    registration_available: bool
