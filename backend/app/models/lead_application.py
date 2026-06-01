from __future__ import annotations

from typing import Any

from psycopg import Connection
from psycopg.types.json import Jsonb


class LeadApplicationModel:
    """
    Заявка «тёплого клиента».

    CREATE TABLE lead_applications (
        id                      SERIAL PRIMARY KEY,
        name                    VARCHAR(120) NOT NULL,
        phone                   VARCHAR(50) NOT NULL,
        email                   VARCHAR(255) NOT NULL,
        budget                  VARCHAR(120) NOT NULL,
        preferred_contact_method VARCHAR(120) NOT NULL,
        comments                TEXT,
        selected_services       JSONB NOT NULL DEFAULT '[]',
        business_niche          VARCHAR(120),
        company_size            VARCHAR(120),
        task_volume             VARCHAR(120),
        contact_role            VARCHAR(120),
        deadline                VARCHAR(120),
        created_at              TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
    """

    TABLE = "lead_applications"
    CREATE_SQL = """
    CREATE TABLE IF NOT EXISTS lead_applications (
        id                      SERIAL PRIMARY KEY,
        name                    VARCHAR(120) NOT NULL,
        phone                   VARCHAR(50) NOT NULL,
        email                   VARCHAR(255) NOT NULL,
        budget                  VARCHAR(120) NOT NULL,
        preferred_contact_method VARCHAR(120) NOT NULL,
        comments                TEXT,
        selected_services       JSONB NOT NULL DEFAULT '[]',
        business_niche          VARCHAR(120),
        company_size            VARCHAR(120),
        task_volume             VARCHAR(120),
        contact_role            VARCHAR(120),
        deadline                VARCHAR(120),
        created_at              TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
    """

    PROFILE_COLUMNS = (
        "business_niche",
        "company_size",
        "task_volume",
        "contact_role",
        "deadline",
    )


class LeadApplicationCRUD:
    @staticmethod
    def create(conn: Connection, data: dict[str, Any]) -> dict[str, Any]:
        payload = dict(data)
        if payload.get("selected_services") is not None:
            payload["selected_services"] = Jsonb(payload["selected_services"])
        sql = f"""
            INSERT INTO {LeadApplicationModel.TABLE} (
                name, phone, email, budget,
                preferred_contact_method, comments, selected_services,
                business_niche, company_size, task_volume, contact_role, deadline
            ) VALUES (
                %(name)s, %(phone)s, %(email)s, %(budget)s,
                %(preferred_contact_method)s, %(comments)s, %(selected_services)s,
                %(business_niche)s, %(company_size)s, %(task_volume)s,
                %(contact_role)s, %(deadline)s
            )
            RETURNING *
        """
        with conn.cursor() as cur:
            cur.execute(sql, payload)
            row = cur.fetchone()
        conn.commit()
        return dict(row)

    @staticmethod
    def get_by_id(conn: Connection, application_id: int) -> dict[str, Any] | None:
        sql = f"SELECT * FROM {LeadApplicationModel.TABLE} WHERE id = %s"
        with conn.cursor() as cur:
            cur.execute(sql, (application_id,))
            row = cur.fetchone()
        return dict(row) if row else None

    @staticmethod
    def list_all(
        conn: Connection, *, limit: int = 100, offset: int = 0
    ) -> list[dict[str, Any]]:
        sql = f"""
            SELECT * FROM {LeadApplicationModel.TABLE}
            ORDER BY created_at DESC
            LIMIT %s OFFSET %s
        """
        with conn.cursor() as cur:
            cur.execute(sql, (limit, offset))
            rows = cur.fetchall()
        return [dict(r) for r in rows]

    @staticmethod
    def update(conn: Connection, application_id: int, data: dict[str, Any]) -> dict[str, Any] | None:
        allowed = {
            "name",
            "phone",
            "email",
            "budget",
            "preferred_contact_method",
            "comments",
            "selected_services",
            *LeadApplicationModel.PROFILE_COLUMNS,
        }
        fields = {k: v for k, v in data.items() if k in allowed and v is not None}
        if not fields:
            return LeadApplicationCRUD.get_by_id(conn, application_id)

        if fields.get("selected_services") is not None:
            fields["selected_services"] = Jsonb(fields["selected_services"])

        set_clause = ", ".join(f"{key} = %({key})s" for key in fields)
        fields["id"] = application_id
        sql = f"""
            UPDATE {LeadApplicationModel.TABLE}
            SET {set_clause}
            WHERE id = %(id)s
            RETURNING *
        """
        with conn.cursor() as cur:
            cur.execute(sql, fields)
            row = cur.fetchone()
        conn.commit()
        return dict(row) if row else None

    @staticmethod
    def delete(conn: Connection, application_id: int) -> bool:
        sql = f"DELETE FROM {LeadApplicationModel.TABLE} WHERE id = %s"
        with conn.cursor() as cur:
            cur.execute(sql, (application_id,))
            deleted = cur.rowcount > 0
        conn.commit()
        return deleted
