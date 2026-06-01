from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.openapi.utils import get_openapi

from app.core.config import settings
from app.core.database import close_pool, init_db, open_pool
from app.routes import api_router


@asynccontextmanager
async def lifespan(_: FastAPI):
    open_pool()
    init_db()
    yield
    close_pool()


_docs = (
    f"{settings.api_prefix}/docs",
    f"{settings.api_prefix}/redoc",
    f"{settings.api_prefix}/openapi.json",
) if settings.api_docs_enabled else (None, None, None)

app = FastAPI(
    title="Autéllo Barskiy API",
    description="Приватный backend контура заявок (доступен только через nginx /api/)",
    version="1.0.0",
    lifespan=lifespan,
    docs_url=_docs[0],
    redoc_url=_docs[1],
    openapi_url=_docs[2],
)

# Запросы идут с того же origin через nginx — CORS не открываем наружу
app.add_middleware(
    CORSMiddleware,
    allow_origins=[],
    allow_credentials=False,
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type"],
)

app.include_router(api_router, prefix=settings.api_prefix)


def custom_openapi():
    if app.openapi_schema:
        return app.openapi_schema
    schema = get_openapi(
        title=app.title,
        version=app.version,
        description=app.description,
        routes=app.routes,
    )
    schema["components"]["securitySchemes"] = {
        "HTTPBearer": {
            "type": "http",
            "scheme": "bearer",
            "bearerFormat": "JWT",
            "description": "Токен из POST /api/auth/login (поле access_token)",
        }
    }
    app.openapi_schema = schema
    return app.openapi_schema


app.openapi = custom_openapi


@app.get(f"{settings.api_prefix}/health")
def health() -> dict[str, str]:
    return {"status": "ok"}
