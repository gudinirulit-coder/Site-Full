from __future__ import annotations

import re
from typing import Any

URGENT_WORDS = (
    "срочно",
    "asap",
    "сегодня",
    "завтра",
    "немедленно",
    "быстрее",
    "горит",
    "дедлайн",
)

PREMIUM_NICHES = (
    "премиум",
    "люкс",
    "дилер",
    "fleet",
    "корпоратив",
    "vip",
    "автосалон",
    "ивент",
    "свадеб",
)

LARGE_COMPANY = ("крупн", "100+", "более 100", "холдинг", "сеть", "департамент")
MEDIUM_COMPANY = ("средн", "15–30", "15-30", "20 участ", "40 авто")
HIGH_VOLUME = ("крупн", "высок", "много", "парк", "10+", "fleet", "пиков", "поток")
EXEC_ROLES = ("владелец", "ceo", "директор", "руковод", "генеральн", "собственник")
INFLUENCER_ROLES = ("менеджер", "организатор", "администратор", "закуп")
NEAR_DEADLINE = ("срочно", "суббот", "недел", "10 дней", "завтра", "сегодня")


def parse_budget_rub(budget: str | None) -> int:
    if not budget:
        return 0
    digits = re.sub(r"[^\d]", "", budget)
    return int(digits) if digits else 0


def _text(*parts: str | None) -> str:
    return " ".join(p for p in parts if p).lower()


def analyze_lead(app: dict[str, Any]) -> dict[str, Any]:
    """Интеллектуальная оценка «температуры льда» заявки."""
    budget_num = parse_budget_rub(app.get("budget"))
    text = _text(
        app.get("comments"),
        app.get("business_niche"),
        app.get("deadline"),
    )
    niche = _text(app.get("business_niche"))
    company = _text(app.get("company_size"))
    volume = _text(app.get("task_volume"))
    role = _text(app.get("contact_role"))
    contact = _text(app.get("preferred_contact_method"))

    services = app.get("selected_services") or []
    if isinstance(services, str):
        services = []
    service_count = len(services)

    score = 0
    reasons: list[str] = []

    # Бюджет
    if budget_num >= 3_000_000:
        score += 32
        reasons.append("Очень высокий бюджет (от 3 млн ₽)")
    elif budget_num >= 1_500_000:
        score += 24
        reasons.append("Высокий бюджет (от 1,5 млн ₽)")
    elif budget_num >= 800_000:
        score += 16
        reasons.append("Солидный бюджет (от 800 тыс ₽)")
    elif budget_num >= 500_000:
        score += 12
        reasons.append("Средний бюджет")
    elif budget_num >= 400_000:
        score += 8
        reasons.append("Рабочий бюджет")
    elif budget_num >= 200_000:
        score += 5
    else:
        score -= 8
        reasons.append("Низкий бюджет")

    # Ниша и компания
    if any(k in niche for k in PREMIUM_NICHES):
        score += 12
        reasons.append("Премиальная ниша")
    if any(k in company for k in LARGE_COMPANY):
        score += 10
        reasons.append("Крупная компания")
    elif any(k in company for k in MEDIUM_COMPANY):
        score += 6
        reasons.append("Средний масштаб компании")
    if any(k in volume for k in HIGH_VOLUME):
        score += 10
        reasons.append("Большой объём задачи")
    elif "средн" in volume:
        score += 5
        reasons.append("Средний объём задачи")
    if any(k in role for k in EXEC_ROLES):
        score += 14
        reasons.append("Решение принимает ЛПР")
    elif any(k in role for k in INFLUENCER_ROLES):
        score += 6
        reasons.append("Контакт влияет на решение")

    # Услуги
    if service_count >= 3:
        score += 12
        reasons.append("Несколько дорогих услуг")
    elif service_count == 2:
        score += 7
    elif service_count == 1:
        score += 3
    if budget_num >= 500_000 and service_count >= 2:
        score += 10
        reasons.append("Пакет услуг при сильном бюджете")

    # Срочность
    if any(w in text for w in URGENT_WORDS):
        score += 15
        reasons.append("Сигналы срочности в тексте")
    deadline_raw = _text(app.get("deadline"))
    if deadline_raw:
        score += 8
        reasons.append("Указан срок")
        if any(w in deadline_raw for w in NEAR_DEADLINE):
            score += 6
            reasons.append("Близкий дедлайн")

    # Канал связи
    if any(k in contact for k in ("telegram", "whatsapp", "телефон", "звонок")):
        score += 5
        reasons.append("Прямой быстрый канал связи")

    score = max(0, min(100, score))

    if score >= 75:
        tier = "hot"
        tier_label = "🔥 Горячий"
        priority = 1
    elif score >= 50:
        tier = "warm"
        tier_label = "🌡 Тёплый"
        priority = 2
    elif score >= 30:
        tier = "cool"
        tier_label = "❄ Прохладный"
        priority = 3
    else:
        tier = "cold"
        tier_label = "🧊 Холодный"
        priority = 4

    worth_time = score >= 35
    personal_manager = score >= 68 or budget_num >= 1_500_000

    department = _resolve_department(niche, services, budget_num, service_count)
    urgency_label = _urgency_label(score, text)

    return {
        "ice_score": score,
        "ice_tier": tier,
        "ice_tier_label": tier_label,
        "priority": priority,
        "worth_time": worth_time,
        "worth_time_label": "Да, стоит" if worth_time else "Низкий приоритет",
        "personal_manager": personal_manager,
        "personal_manager_label": "Нужен персональный менеджер"
        if personal_manager
        else "Стандартная обработка",
        "department": department,
        "urgency_label": urgency_label,
        "budget_rub": budget_num,
        "reasons": reasons[:6],
    }


def _urgency_label(score: int, text: str) -> str:
    if score >= 75 or any(w in text for w in ("сегодня", "завтра", "срочно", "немедленно")):
        return "Высокая срочность"
    if score >= 50:
        return "Средняя срочность"
    return "Низкая срочность"


def _resolve_department(
    niche: str, services: list, budget_num: int, service_count: int
) -> str:
    titles = " ".join(
        (s.get("title") or "").lower() for s in services if isinstance(s, dict)
    )
    combined = f"{niche} {titles}"
    if any(k in combined for k in ("аудио", "bose", "музык", "акустик")):
        return "Отдел аудио и электроники"
    if any(k in combined for k in ("керамик", "полиров", "детейл", "химчист")):
        return "Детейлинг и защита"
    if budget_num >= 1_500_000 or service_count >= 3:
        return "Премиум-сопровождение"
    if any(k in niche for k in ("корпоратив", "fleet", "автопарк")):
        return "Корпоративный отдел"
    return "Общий отдел продаж"
