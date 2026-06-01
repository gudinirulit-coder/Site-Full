from collections.abc import Generator
from contextlib import contextmanager

from psycopg import Connection
from psycopg.rows import dict_row
from psycopg_pool import ConnectionPool

from app.core.config import settings
from app.models.admin_config import AdminConfigModel
from app.models.admin_user import AdminUserModel
from app.models.behavior_metric import BehaviorMetricModel
from app.models.lead_application import LeadApplicationModel
from app.models.lead_behavior import LeadBehaviorModel

_pool: ConnectionPool | None = None

_MIGRATE_SQL = """
DROP TABLE IF EXISTS lead_behaviors CASCADE;
DROP TABLE IF EXISTS lead_applications CASCADE;
"""


def open_pool() -> None:
    global _pool
    if _pool is None:
        _pool = ConnectionPool(
            conninfo=settings.database_url,
            kwargs={"row_factory": dict_row},
            min_size=1,
            max_size=10,
        )


def close_pool() -> None:
    global _pool
    if _pool is not None:
        _pool.close()
        _pool = None


@contextmanager
def get_connection() -> Generator[Connection, None, None]:
    if _pool is None:
        raise RuntimeError("Database pool is not initialized")
    with _pool.connection() as conn:
        yield conn


def _column_exists(cur, table: str, column: str) -> bool:
    cur.execute(
        """
        SELECT EXISTS (
            SELECT 1 FROM information_schema.columns
            WHERE table_schema = 'public'
              AND table_name = %s
              AND column_name = %s
        )
        """,
        (table, column),
    )
    return cur.fetchone()["exists"]


def init_db() -> None:
    """Создаёт таблицы; пересоздаёт lead_* при устаревшей схеме заявок."""
    ddl = [
        LeadApplicationModel.CREATE_SQL,
        LeadBehaviorModel.CREATE_SQL,
        AdminConfigModel.CREATE_SQL,
        AdminUserModel.CREATE_SQL,
        BehaviorMetricModel.CREATE_SQL,
    ]
    with get_connection() as conn:
        with conn.cursor() as cur:
            needs_lead_migrate = (
                _column_exists(cur, "lead_applications", "contact_data")
                or _column_exists(cur, "lead_applications", "first_name")
                or _column_exists(cur, "lead_applications", "business_info")
                or (
                    _column_exists(cur, "lead_applications", "id")
                    and not _column_exists(cur, "lead_applications", "name")
                )
            )
            if needs_lead_migrate:
                cur.execute(_MIGRATE_SQL)
            needs_admin_migrate = _column_exists(cur, "admin_config", "category")
            if needs_admin_migrate:
                cur.execute("DROP TABLE IF EXISTS admin_config CASCADE;")
            if (
                _column_exists(cur, "lead_applications", "id")
                and not _column_exists(cur, "lead_applications", "selected_services")
            ):
                cur.execute(
                    """
                    ALTER TABLE lead_applications
                    ADD COLUMN selected_services JSONB NOT NULL DEFAULT '[]'
                    """
                )
            for col in (
                "business_niche",
                "company_size",
                "task_volume",
                "contact_role",
                "deadline",
            ):
                if _column_exists(cur, "lead_applications", "id") and not _column_exists(
                    cur, "lead_applications", col
                ):
                    cur.execute(
                        f"ALTER TABLE lead_applications ADD COLUMN {col} VARCHAR(120)"
                    )
            for statement in ddl:
                cur.execute(statement)
        conn.commit()
