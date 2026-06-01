from __future__ import annotations

from typing import Any

from psycopg import Connection


class BehaviorMetricModel:
    """
    Потоковые снимки поведения на главной странице (для хит-карты и аналитики).

    CREATE TABLE behavior_metrics (
        id                  SERIAL PRIMARY KEY,
        application_id      INTEGER NOT NULL DEFAULT 0,
        time_on_page        INTEGER NOT NULL DEFAULT 0,
        buttons_clicked     TEXT,
        cursor_positions    TEXT,
        return_frequency    INTEGER NOT NULL DEFAULT 0,
        collected_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
    """

    TABLE = "behavior_metrics"
    CREATE_SQL = """
    CREATE TABLE IF NOT EXISTS behavior_metrics (
        id                  SERIAL PRIMARY KEY,
        application_id      INTEGER NOT NULL DEFAULT 0,
        time_on_page        INTEGER NOT NULL DEFAULT 0,
        buttons_clicked     TEXT,
        cursor_positions    TEXT,
        return_frequency    INTEGER NOT NULL DEFAULT 0,
        collected_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
    CREATE INDEX IF NOT EXISTS idx_behavior_metrics_collected_at
        ON behavior_metrics (collected_at DESC);
    CREATE INDEX IF NOT EXISTS idx_behavior_metrics_application_id
        ON behavior_metrics (application_id);
    """


class BehaviorMetricCRUD:
    @staticmethod
    def create(conn: Connection, data: dict[str, Any]) -> dict[str, Any]:
        sql = f"""
            INSERT INTO {BehaviorMetricModel.TABLE} (
                application_id, time_on_page, buttons_clicked,
                cursor_positions, return_frequency
            ) VALUES (
                %(application_id)s, %(time_on_page)s, %(buttons_clicked)s,
                %(cursor_positions)s, %(return_frequency)s
            )
            RETURNING *
        """
        with conn.cursor() as cur:
            cur.execute(sql, data)
            row = cur.fetchone()
        conn.commit()
        return dict(row)

    @staticmethod
    def list_all(
        conn: Connection,
        *,
        limit: int = 500,
        offset: int = 0,
        application_id: int | None = None,
    ) -> list[dict[str, Any]]:
        where = ""
        params: list[Any] = []
        if application_id is not None:
            where = "WHERE application_id = %s"
            params.append(application_id)
        sql = f"""
            SELECT * FROM {BehaviorMetricModel.TABLE}
            {where}
            ORDER BY collected_at DESC
            LIMIT %s OFFSET %s
        """
        params.extend([limit, offset])
        with conn.cursor() as cur:
            cur.execute(sql, params)
            rows = cur.fetchall()
        return [dict(r) for r in rows]
