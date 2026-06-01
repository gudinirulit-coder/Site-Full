from fastapi import APIRouter, Depends, HTTPException, status

from app.core.database import get_connection
from app.core.security import (
    create_access_token,
    get_current_admin,
    hash_password,
    verify_password,
)
from app.models.admin_user import AdminUserCRUD
from app.schemas.admin_user import (
    AdminUserLogin,
    AdminUserPublic,
    AdminUserRegister,
    RegistrationAvailableResponse,
    TokenResponse,
)

router = APIRouter(prefix="/auth", tags=["auth"])


@router.get("/registration-available", response_model=RegistrationAvailableResponse)
def registration_available() -> RegistrationAvailableResponse:
    with get_connection() as conn:
        count = AdminUserCRUD.count(conn)
    return RegistrationAvailableResponse(registration_available=count == 0)


@router.post("/register", response_model=TokenResponse, status_code=201)
def register(body: AdminUserRegister) -> TokenResponse:
    login = body.login.strip().lower()
    with get_connection() as conn:
        if AdminUserCRUD.count(conn) > 0:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Registration is closed",
            )
        if AdminUserCRUD.get_by_login(conn, login):
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="Login already exists",
            )
        user = AdminUserCRUD.create(
            conn,
            {"login": login, "password_hash": hash_password(body.password)},
        )
    token = create_access_token(user_id=user["id"], login=user["login"])
    return TokenResponse(access_token=token)


@router.post("/login", response_model=TokenResponse)
def login(body: AdminUserLogin) -> TokenResponse:
    login = body.login.strip().lower()
    with get_connection() as conn:
        row = AdminUserCRUD.get_by_login(conn, login)
    if not row or not verify_password(body.password, row["password_hash"]):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid login or password",
        )
    token = create_access_token(user_id=row["id"], login=row["login"])
    return TokenResponse(access_token=token)


@router.get("/me", response_model=AdminUserPublic)
def me(admin: AdminUserPublic = Depends(get_current_admin)) -> AdminUserPublic:
    return admin
