from fastapi import APIRouter

from app.routes.admin_config import router as admin_config_router
from app.routes.auth import router as auth_router
from app.routes.behavior_metrics import router as behavior_metrics_router
from app.routes.lead_applications import router as lead_applications_router
from app.routes.lead_behaviors import router as lead_behaviors_router

api_router = APIRouter()
api_router.include_router(auth_router)
api_router.include_router(behavior_metrics_router)
api_router.include_router(lead_applications_router)
api_router.include_router(lead_behaviors_router)
api_router.include_router(admin_config_router)

__all__ = ["api_router"]
