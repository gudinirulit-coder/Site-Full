# Autéllo Barskiy

Веб-стек для приёма заявок: **Nginx** (публичный) → **FastAPI** + **PostgreSQL** + **pgAdmin**.

## Стек

- **Frontend:** Vite, TypeScript → статика в `nginx/html/`
- **Backend:** FastAPI, psycopg3
- **Инфраструктура:** Docker Compose (nginx, backend, postgres, watchtower). Снаружи только nginx (80/443); API — через `/api/`

## Быстрый старт

```bash
cp .env.example .env
# заполните POSTGRES_* и PGADMIN_*

docker compose up -d --build
```

Сайт: порт **80**. API: `/api/docs`.

Сборка фронтенда:

```bash
cd frontend && npm install && npm run build
```

## Структура

| Путь | Назначение |
|------|------------|
| `frontend/` | Исходники UI |
| `backend/` | API и миграции БД |
| `nginx/` | Конфиг и собранная статика |
| `docker-compose.yml` | Сервисы |

## Безопасность

- Файл `.env` не коммитится — только `.env.example`.
- Backend доступен только внутри Docker-сети, снаружи — Nginx.
