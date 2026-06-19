"""SQLite persistence for chat conversations and messages."""
import sqlite3
import threading
import time
import uuid
from contextlib import contextmanager

from . import config

DB_PATH = config.DATA_DIR / "conversations.db"
_local = threading.local()


def _conn() -> sqlite3.Connection:
    conn = getattr(_local, "conn", None)
    if conn is None:
        conn = sqlite3.connect(str(DB_PATH), check_same_thread=False)
        conn.row_factory = sqlite3.Row
        conn.execute("PRAGMA journal_mode=WAL;")
        _local.conn = conn
    return conn


@contextmanager
def _cursor():
    conn = _conn()
    cur = conn.cursor()
    try:
        yield cur
        conn.commit()
    finally:
        cur.close()


def init_db() -> None:
    with _cursor() as cur:
        cur.execute(
            """
            CREATE TABLE IF NOT EXISTS conversations (
                id          TEXT PRIMARY KEY,
                title       TEXT NOT NULL,
                collection  TEXT NOT NULL,
                created_at  REAL NOT NULL,
                updated_at  REAL NOT NULL
            )
            """
        )
        cur.execute(
            """
            CREATE TABLE IF NOT EXISTS messages (
                id               INTEGER PRIMARY KEY AUTOINCREMENT,
                conversation_id  TEXT NOT NULL,
                role             TEXT NOT NULL,
                content          TEXT NOT NULL,
                created_at       REAL NOT NULL,
                FOREIGN KEY (conversation_id) REFERENCES conversations(id) ON DELETE CASCADE
            )
            """
        )
        cur.execute(
            "CREATE INDEX IF NOT EXISTS idx_messages_conv ON messages(conversation_id)"
        )


def create_conversation(title: str, collection: str) -> dict:
    now = time.time()
    cid = uuid.uuid4().hex
    with _cursor() as cur:
        cur.execute(
            "INSERT INTO conversations (id, title, collection, created_at, updated_at)"
            " VALUES (?, ?, ?, ?, ?)",
            (cid, title, collection, now, now),
        )
    return {
        "id": cid,
        "title": title,
        "collection": collection,
        "created_at": now,
        "updated_at": now,
    }


def list_conversations() -> list[dict]:
    with _cursor() as cur:
        cur.execute(
            "SELECT id, title, collection, created_at, updated_at"
            " FROM conversations ORDER BY updated_at DESC"
        )
        return [dict(r) for r in cur.fetchall()]


def get_conversation(cid: str) -> dict | None:
    with _cursor() as cur:
        cur.execute(
            "SELECT id, title, collection, created_at, updated_at"
            " FROM conversations WHERE id = ?",
            (cid,),
        )
        row = cur.fetchone()
        if row is None:
            return None
        conv = dict(row)
        cur.execute(
            "SELECT role, content, created_at FROM messages"
            " WHERE conversation_id = ? ORDER BY id ASC",
            (cid,),
        )
        conv["messages"] = [dict(m) for m in cur.fetchall()]
        return conv


def add_message(cid: str, role: str, content: str) -> None:
    now = time.time()
    with _cursor() as cur:
        cur.execute(
            "INSERT INTO messages (conversation_id, role, content, created_at)"
            " VALUES (?, ?, ?, ?)",
            (cid, role, content, now),
        )
        cur.execute(
            "UPDATE conversations SET updated_at = ? WHERE id = ?", (now, cid)
        )


def rename_conversation(cid: str, title: str) -> bool:
    with _cursor() as cur:
        cur.execute(
            "UPDATE conversations SET title = ?, updated_at = ? WHERE id = ?",
            (title, time.time(), cid),
        )
        return cur.rowcount > 0


def delete_conversation(cid: str) -> bool:
    with _cursor() as cur:
        cur.execute("DELETE FROM messages WHERE conversation_id = ?", (cid,))
        cur.execute("DELETE FROM conversations WHERE id = ?", (cid,))
        return cur.rowcount > 0
