from fastapi import APIRouter, Depends, HTTPException, Query

from app.core.database import get_connection
from app.core.security import get_current_admin
from app.schemas.admin_user import AdminUserPublic
from app.models.lead_behavior import LeadBehaviorCRUD
from app.schemas.lead_behavior import (
    LeadBehaviorCreate,
    LeadBehaviorPublic,
    LeadBehaviorUpdate,
)

router = APIRouter(prefix="/behaviors", tags=["behaviors"])


@router.post("", response_model=LeadBehaviorPublic, status_code=201)
def create_behavior(
    body: LeadBehaviorCreate,
    _: AdminUserPublic = Depends(get_current_admin),
) -> LeadBehaviorPublic:
    with get_connection() as conn:
        existing = LeadBehaviorCRUD.get_by_application_id(conn, body.application_id)
        if existing:
            raise HTTPException(
                status_code=409,
                detail="Behavior record already exists for this application",
            )
        row = LeadBehaviorCRUD.create(conn, body.model_dump())
    return LeadBehaviorPublic(**row)


@router.get("", response_model=list[LeadBehaviorPublic])
def list_behaviors(
    limit: int = Query(100, ge=1, le=500),
    offset: int = Query(0, ge=0),
    _: AdminUserPublic = Depends(get_current_admin),
) -> list[LeadBehaviorPublic]:
    with get_connection() as conn:
        rows = LeadBehaviorCRUD.list_all(conn, limit=limit, offset=offset)
    return [LeadBehaviorPublic(**r) for r in rows]


@router.get("/{application_id}", response_model=LeadBehaviorPublic)
def get_behavior(
    application_id: int,
    _: AdminUserPublic = Depends(get_current_admin),
) -> LeadBehaviorPublic:
    with get_connection() as conn:
        row = LeadBehaviorCRUD.get_by_application_id(conn, application_id)
    if not row:
        raise HTTPException(status_code=404, detail="Behavior record not found")
    return LeadBehaviorPublic(**row)


@router.patch("/{application_id}", response_model=LeadBehaviorPublic)
def update_behavior(
    application_id: int,
    body: LeadBehaviorUpdate,
    _: AdminUserPublic = Depends(get_current_admin),
) -> LeadBehaviorPublic:
    with get_connection() as conn:
        row = LeadBehaviorCRUD.update(
            conn, application_id, body.model_dump(exclude_unset=True)
        )
    if not row:
        raise HTTPException(status_code=404, detail="Behavior record not found")
    return LeadBehaviorPublic(**row)


@router.delete("/{application_id}", status_code=204)
def delete_behavior(
    application_id: int,
    _: AdminUserPublic = Depends(get_current_admin),
) -> None:
    with get_connection() as conn:
        deleted = LeadBehaviorCRUD.delete(conn, application_id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Behavior record not found")
