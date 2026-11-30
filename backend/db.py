"""SQLite storage for the public prediction history."""

from __future__ import annotations

import json
import sqlite3
from contextlib import contextmanager
from datetime import datetime, timezone
from pathlib import Path

from . import config

SCHEMA = """
CREATE TABLE IF NOT EXISTS predictions (
    id TEXT PRIMARY KEY,
    image BLOB NOT NULL,
    image_mime TEXT NOT NULL,
    predictions TEXT NOT NULL,
    inference_time_ms REAL NOT NULL,
    description TEXT,
    treatment TEXT,
    created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_predictions_created_at
    ON predictions (created_at DESC);
"""


def connect() -> sqlite3.Connection:
    path = Path(config.DATABASE_PATH)
    path.parent.mkdir(parents=True, exist_ok=True)
    connection = sqlite3.connect(path, timeout=10)
    connection.row_factory = sqlite3.Row
    connection.execute("PRAGMA busy_timeout = 5000")
    return connection


@contextmanager
def session():
    connection = connect()
    try:
        yield connection
        connection.commit()
    finally:
        connection.close()


def init_db() -> None:
    with session() as connection:
        connection.execute("PRAGMA journal_mode = WAL")
        connection.executescript(SCHEMA)


def save_prediction(
    prediction_id: str,
    image: bytes,
    image_mime: str,
    predictions: list[dict],
    inference_time_ms: float,
) -> None:
    created_at = datetime.now(timezone.utc).isoformat().replace("+00:00", "Z")
    with session() as connection:
        connection.execute(
            """
            INSERT INTO predictions
                (id, image, image_mime, predictions, inference_time_ms, created_at)
            VALUES (?, ?, ?, ?, ?, ?)
            """,
            (
                prediction_id,
                image,
                image_mime,
                json.dumps(predictions),
                inference_time_ms,
                created_at,
            ),
        )


def list_predictions() -> list[dict]:
    with session() as connection:
        rows = connection.execute(
            """
            SELECT id, predictions, inference_time_ms, description, treatment, created_at
            FROM predictions
            ORDER BY created_at DESC
            """
        ).fetchall()
    return [_row_to_dict(row) for row in rows]


def get_prediction(prediction_id: str) -> dict | None:
    with session() as connection:
        row = connection.execute(
            "SELECT * FROM predictions WHERE id = ?", (prediction_id,)
        ).fetchone()
    return _row_to_dict(row) if row else None


def get_image(prediction_id: str) -> tuple[bytes, str] | None:
    with session() as connection:
        row = connection.execute(
            "SELECT image, image_mime FROM predictions WHERE id = ?", (prediction_id,)
        ).fetchone()
    return (row["image"], row["image_mime"]) if row else None


def update_text(prediction_id: str, field: str, text: str) -> bool:
    if field not in {"description", "treatment"}:
        raise ValueError(f"unknown field: {field}")
    with session() as connection:
        cursor = connection.execute(
            f"UPDATE predictions SET {field} = ? WHERE id = ?",
            (text, prediction_id),
        )
        return cursor.rowcount > 0


def _row_to_dict(row: sqlite3.Row) -> dict:
    return {
        "id": row["id"],
        "imageUrl": f"/api/uploads/{row['id']}",
        "predictions": json.loads(row["predictions"]),
        "inferenceTimeMs": row["inference_time_ms"],
        "description": row["description"],
        "treatment": row["treatment"],
        "createdAt": row["created_at"],
    }
