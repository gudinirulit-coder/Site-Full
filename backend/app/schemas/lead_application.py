from datetime import datetime

from pydantic import BaseModel, Field

from app.schemas.lead_behavior import LeadBehaviorNestedCreate, LeadBehaviorPublic


class SelectedServiceItem(BaseModel):
    id: int
    title: str
    price: str | None = None


class LeadApplicationBase(BaseModel):
    name: str = Field(..., max_length=120)
    phone: str = Field(..., max_length=50)
    email: str = Field(..., max_length=255)
    budget: str = Field(..., max_length=120, description="Бюджет")
    preferred_contact_method: str = Field(..., max_length=120)
    comments: str | None = None
    selected_services: list[SelectedServiceItem] = Field(
        default_factory=list,
        description="Выбранные услуги (одна или несколько)",
    )
    business_niche: str | None = Field(None, max_length=120, description="Ниша бизнеса")
    company_size: str | None = Field(None, max_length=120, description="Размер компании")
    task_volume: str | None = Field(None, max_length=120, description="Объём задачи")
    contact_role: str | None = Field(None, max_length=120, description="Роль заполняющего")
    deadline: str | None = Field(None, max_length=120, description="Желаемый срок")


class LeadApplicationCreate(LeadApplicationBase):
    pass


class LeadApplicationUpdate(BaseModel):
    name: str | None = Field(None, max_length=120)
    phone: str | None = Field(None, max_length=50)
    email: str | None = Field(None, max_length=255)
    budget: str | None = Field(None, max_length=120)
    preferred_contact_method: str | None = Field(None, max_length=120)
    comments: str | None = None
    selected_services: list[SelectedServiceItem] | None = None
    business_niche: str | None = Field(None, max_length=120)
    company_size: str | None = Field(None, max_length=120)
    task_volume: str | None = Field(None, max_length=120)
    contact_role: str | None = Field(None, max_length=120)
    deadline: str | None = Field(None, max_length=120)


class LeadApplicationPublic(LeadApplicationBase):
    id: int
    created_at: datetime

    model_config = {"from_attributes": True}


class LeadSubmissionCreate(BaseModel):
    """Единый пакет от фронта: заявка + лид-метрики."""

    application: LeadApplicationCreate
    behavior: LeadBehaviorNestedCreate


class LeadSubmissionPublic(BaseModel):
    application: LeadApplicationPublic
    behavior: LeadBehaviorPublic
