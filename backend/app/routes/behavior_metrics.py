from fastapi import APIRouter, Depends, Query

from app.core.database import get_connection
from app.core.security import get_current_admin
from app.models.behavior_metric import BehaviorMetricCRUD
from app.schemas.admin_user import AdminUserPublic
from app.schemas.behavior_metric import BehaviorMetricCreate, BehaviorMetricPublic

router = APIRouter(prefix="/behavior-metrics", tags=["behavior-metrics"])


@router.post("", response_model=BehaviorMetricPublic, status_code=201)
@router.post("/", response_model=BehaviorMetricPublic, status_code=201)
def ingest_behavior_metric(body: BehaviorMetricCreate) -> BehaviorMetricPublic:
    """Приём метрик с главной страницы (публично, раз в секунду)."""
    with get_connection() as conn:
        row = BehaviorMetricCRUD.create(conn, body.model_dump())
    return BehaviorMetricPublic(**row)


@router.get("", response_model=list[BehaviorMetricPublic])
def list_behavior_metrics(
    limit: int = Query(500, ge=1, le=5000),
    offset: int = Query(0, ge=0),
    application_id: int | None = Query(None, ge=0),
    _: AdminUserPublic = Depends(get_current_admin),
) -> list[BehaviorMetricPublic]:
    """Список метрик для админ-аналитики (только с JWT)."""
    with get_connection() as conn:
        rows = BehaviorMetricCRUD.list_all(
            conn, limit=limit, offset=offset, application_id=application_id
        )
    return [BehaviorMetricPublic(**r) for r in rows]
