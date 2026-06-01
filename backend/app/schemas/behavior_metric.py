from datetime import datetime

from pydantic import BaseModel, Field


class BehaviorMetricCreate(BaseModel):
    application_id: int = Field(0, ge=0)
    time_on_page: int = Field(0, ge=0, description="Время на странице, секунды")
    buttons_clicked: str = Field("", description="JSON или текст: клики по кнопкам")
    cursor_positions: str = Field("", description="JSON: позиции курсора для хит-карты")
    return_frequency: int = Field(0, ge=0)


class BehaviorMetricPublic(BaseModel):
    id: int
    application_id: int
    time_on_page: int
    buttons_clicked: str | None
    cursor_positions: str | None
    return_frequency: int
    collected_at: datetime

    model_config = {"from_attributes": True}
