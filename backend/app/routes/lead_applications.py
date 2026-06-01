from fastapi import APIRouter, Depends, HTTPException, Query

from app.core.database import get_connection
from app.core.security import get_current_admin
from app.schemas.admin_user import AdminUserPublic
from app.models.lead_application import LeadApplicationCRUD
from app.models.lead_behavior import LeadBehaviorCRUD
from app.schemas.lead_analysis import (
    ApplicationsDashboardStats,
    LeadApplicationAnalyzed,
    LeadIceAnalysis,
)
from app.schemas.lead_application import (
    LeadApplicationCreate,
    LeadApplicationPublic,
    LeadApplicationUpdate,
    LeadSubmissionCreate,
    LeadSubmissionPublic,
)
from app.schemas.lead_behavior import LeadBehaviorPublic
from app.services.lead_scoring import analyze_lead

router = APIRouter(prefix="/applications", tags=["applications"])


def _to_analyzed(row: dict) -> LeadApplicationAnalyzed:
    analysis = analyze_lead(row)
    return LeadApplicationAnalyzed(
        **row,
        analysis=LeadIceAnalysis(**analysis),
    )


def _sort_analyzed(items: list[LeadApplicationAnalyzed]) -> list[LeadApplicationAnalyzed]:
    return sorted(
        items,
        key=lambda x: (x.analysis.priority, -x.analysis.ice_score, x.created_at),
    )


def _sync_selected_services_from_metrics(
    application_data: dict, metrics: dict
) -> dict:
    """Дублирует выбранные услуги в заявку, если фронт передал их только в metrics."""
    if application_data.get("selected_services"):
        return application_data
    ids = metrics.get("selected_service_ids") or []
    titles = metrics.get("selected_service_titles") or []
    if not ids:
        return application_data
    application_data["selected_services"] = [
        {"id": int(sid), "title": str(titles[i]) if i < len(titles) else ""}
        for i, sid in enumerate(ids)
    ]
    return application_data


@router.post("/submit", response_model=LeadSubmissionPublic, status_code=201)
def submit_lead(payload: LeadSubmissionCreate) -> LeadSubmissionPublic:
    """Приём единого пакета от фронта: заявка + лид-метрики."""
    with get_connection() as conn:
        app_data = payload.application.model_dump()
        app_data = _sync_selected_services_from_metrics(
            app_data, payload.behavior.metrics
        )
        application = LeadApplicationCRUD.create(conn, app_data)
        behavior_data = payload.behavior.model_dump()
        behavior_data["application_id"] = application["id"]
        behavior = LeadBehaviorCRUD.create(conn, behavior_data)
    return LeadSubmissionPublic(
        application=LeadApplicationPublic(**application),
        behavior=LeadBehaviorPublic(**behavior),
    )


@router.post("", response_model=LeadApplicationPublic, status_code=201)
def create_application(
    body: LeadApplicationCreate,
    _: AdminUserPublic = Depends(get_current_admin),
) -> LeadApplicationPublic:
    with get_connection() as conn:
        row = LeadApplicationCRUD.create(conn, body.model_dump())
    return LeadApplicationPublic(**row)


@router.get("/dashboard")
def applications_dashboard(
    limit: int = Query(200, ge=1, le=500),
    _: AdminUserPublic = Depends(get_current_admin),
) -> dict:
    """Сводка и заявки с анализом «температуры льда», отсортированные по приоритету."""
    with get_connection() as conn:
        rows = LeadApplicationCRUD.list_all(conn, limit=limit, offset=0)
    analyzed = _sort_analyzed([_to_analyzed(r) for r in rows])
    stats = ApplicationsDashboardStats(
        total=len(analyzed),
        hot=sum(1 for a in analyzed if a.analysis.ice_tier == "hot"),
        warm=sum(1 for a in analyzed if a.analysis.ice_tier == "warm"),
        cool=sum(1 for a in analyzed if a.analysis.ice_tier == "cool"),
        cold=sum(1 for a in analyzed if a.analysis.ice_tier == "cold"),
        worth_time=sum(1 for a in analyzed if a.analysis.worth_time),
        need_manager=sum(1 for a in analyzed if a.analysis.personal_manager),
    )
    return {"stats": stats, "applications": analyzed}


@router.get("", response_model=list[LeadApplicationPublic])
def list_applications(
    limit: int = Query(100, ge=1, le=500),
    offset: int = Query(0, ge=0),
    analyzed: bool = Query(False, description="Вернуть с анализом и сортировкой"),
    _: AdminUserPublic = Depends(get_current_admin),
) -> list[LeadApplicationPublic] | list[LeadApplicationAnalyzed]:
    with get_connection() as conn:
        rows = LeadApplicationCRUD.list_all(conn, limit=limit, offset=offset)
    if analyzed:
        return _sort_analyzed([_to_analyzed(r) for r in rows])
    return [LeadApplicationPublic(**r) for r in rows]


@router.get("/{application_id}/analysis", response_model=LeadApplicationAnalyzed)
def get_application_analysis(
    application_id: int,
    _: AdminUserPublic = Depends(get_current_admin),
) -> LeadApplicationAnalyzed:
    with get_connection() as conn:
        row = LeadApplicationCRUD.get_by_id(conn, application_id)
    if not row:
        raise HTTPException(status_code=404, detail="Application not found")
    return _to_analyzed(row)


@router.get("/{application_id}", response_model=LeadApplicationPublic)
def get_application(
    application_id: int,
    _: AdminUserPublic = Depends(get_current_admin),
) -> LeadApplicationPublic:
    with get_connection() as conn:
        row = LeadApplicationCRUD.get_by_id(conn, application_id)
    if not row:
        raise HTTPException(status_code=404, detail="Application not found")
    return LeadApplicationPublic(**row)


@router.patch("/{application_id}", response_model=LeadApplicationPublic)
def update_application(
    application_id: int,
    body: LeadApplicationUpdate,
    _: AdminUserPublic = Depends(get_current_admin),
) -> LeadApplicationPublic:
    with get_connection() as conn:
        row = LeadApplicationCRUD.update(
            conn, application_id, body.model_dump(exclude_unset=True)
        )
    if not row:
        raise HTTPException(status_code=404, detail="Application not found")
    return LeadApplicationPublic(**row)


@router.delete("/{application_id}", status_code=204)
def delete_application(
    application_id: int,
    _: AdminUserPublic = Depends(get_current_admin),
) -> None:
    with get_connection() as conn:
        deleted = LeadApplicationCRUD.delete(conn, application_id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Application not found")
