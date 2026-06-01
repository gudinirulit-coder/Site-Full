from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Query, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from app.core.database import get_connection
from app.core.security import decode_access_token, get_current_admin
from app.models.admin_config import AdminConfigCRUD
from app.schemas.admin_config import (
    AdminConfigCreate,
    AdminConfigPublic,
    AdminConfigUpdate,
)
from app.schemas.admin_user import AdminUserPublic

router = APIRouter(prefix="/admin", tags=["admin"])
_bearer = HTTPBearer(auto_error=False)


def _require_admin(
    credentials: Annotated[HTTPAuthorizationCredentials | None, Depends(_bearer)],
) -> AdminUserPublic:
    if credentials is None or credentials.scheme.lower() != "bearer":
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Not authenticated",
            headers={"WWW-Authenticate": "Bearer"},
        )
    payload = decode_access_token(credentials.credentials)
    from app.models.admin_user import AdminUserCRUD

    user_id = int(payload["sub"])
    with get_connection() as conn:
        row = AdminUserCRUD.get_by_id(conn, user_id)
    if not row:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="User not found")
    return AdminUserPublic(**row)


@router.post("", response_model=AdminConfigPublic, status_code=201)
def create_admin_item(
    body: AdminConfigCreate,
    _: AdminUserPublic = Depends(get_current_admin),
) -> AdminConfigPublic:
    with get_connection() as conn:
        row = AdminConfigCRUD.create(conn, body.model_dump())
    return AdminConfigPublic(**row)


@router.get("", response_model=list[AdminConfigPublic])
def list_admin_items(
    active_only: bool = Query(False, description="Только услуги для публичного сайта"),
    limit: int = Query(200, ge=1, le=500),
    offset: int = Query(0, ge=0),
    credentials: Annotated[HTTPAuthorizationCredentials | None, Depends(_bearer)] = None,
) -> list[AdminConfigPublic]:
    if not active_only:
        _require_admin(credentials)
    with get_connection() as conn:
        rows = AdminConfigCRUD.list_all(
            conn,
            active_only=active_only,
            limit=limit,
            offset=offset,
        )
    return [AdminConfigPublic(**r) for r in rows]


@router.get("/{item_id}", response_model=AdminConfigPublic)
def get_admin_item(
    item_id: int,
    _: AdminUserPublic = Depends(get_current_admin),
) -> AdminConfigPublic:
    with get_connection() as conn:
        row = AdminConfigCRUD.get_by_id(conn, item_id)
    if not row:
        raise HTTPException(status_code=404, detail="Service not found")
    return AdminConfigPublic(**row)


@router.patch("/{item_id}", response_model=AdminConfigPublic)
def update_admin_item(
    item_id: int,
    body: AdminConfigUpdate,
    _: AdminUserPublic = Depends(get_current_admin),
) -> AdminConfigPublic:
    with get_connection() as conn:
        row = AdminConfigCRUD.update(
            conn, item_id, body.model_dump(exclude_unset=True)
        )
    if not row:
        raise HTTPException(status_code=404, detail="Service not found")
    return AdminConfigPublic(**row)


@router.delete("/{item_id}", status_code=204)
def delete_admin_item(
    item_id: int,
    _: AdminUserPublic = Depends(get_current_admin),
) -> None:
    with get_connection() as conn:
        deleted = AdminConfigCRUD.delete(conn, item_id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Service not found")
