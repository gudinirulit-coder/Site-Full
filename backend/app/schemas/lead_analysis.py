from pydantic import BaseModel

from app.schemas.lead_application import LeadApplicationPublic


class LeadIceAnalysis(BaseModel):
    ice_score: int
    ice_tier: str
    ice_tier_label: str
    priority: int
    worth_time: bool
    worth_time_label: str
    personal_manager: bool
    personal_manager_label: str
    department: str
    urgency_label: str
    budget_rub: int
    reasons: list[str]


class LeadApplicationAnalyzed(LeadApplicationPublic):
    analysis: LeadIceAnalysis


class ApplicationsDashboardStats(BaseModel):
    total: int
    hot: int
    warm: int
    cool: int
    cold: int
    worth_time: int
    need_manager: int
