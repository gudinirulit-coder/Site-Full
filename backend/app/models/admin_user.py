from __future__ import annotations

from typing import Any

from psycopg import Connection


class AdminUserModel:
    """
    Администраторы панели управления.

    CREATE TABLE admin_users (
        id              SERIAL PRIMARY KEY,
        login           VARCHAR(64) NOT NULL UNIQUE,
        password_hash   VARCHAR(255) NOT NULL,
        created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
    """

    TABLE = "admin_users"
    CREATE_SQL = """
    CREATE TABLE IF NOT EXISTS admin_users (
        id              SERIAL PRIMARY KEY,
        login           VARCHAR(64) NOT NULL UNIQUE,
        password_hash   VARCHAR(255) NOT NULL,
        created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  """


class AdminUserCRUD:
    @staticmethod
    def count(conn: Connection) -> int:
        sql = f"SELECT COUNT(*)::int AS cnt FROM {AdminUserModel.TABLE}"
        with conn.cursor() as cur:
            cur.execute(sql)
            row = cur.fetchone()
        return int(row["cnt"])

    @staticmethod
    def create(conn: Connection, data: dict[str, Any]) -> dict[str, Any]:
        sql = f"""
            INSERT INTO {AdminUserModel.TABLE} (login, password_hash)
            VALUES (%(login)s, %(password_hash)s)
            RETURNING id, login, created_at
        """
        with conn.cursor() as cur:
            cur.execute(sql, data)
            row = cur.fetchone()
        conn.commit()
        return dict(row)

    @staticmethod
    def get_by_id(conn: Connection, user_id: int) -> dict[str, Any] | None:
        sql = f"""
            SELECT id, login, created_at
            FROM {AdminUserModel.TABLE}
            WHERE id = %s
        """
        with conn.cursor() as cur:
            cur.execute(sql, (user_id,))
            row = cur.fetchone()
        return dict(row) if row else None

    @staticmethod
    def get_by_login(conn: Connection, login: str) -> dict[str, Any] | None:
        sql = f"SELECT * FROM {AdminUserModel.TABLE} WHERE login = %s"
        with conn.cursor() as cur:
            cur.execute(sql, (login.strip().lower(),))
            row = cur.fetchone()
        return dict(row) if row else None
