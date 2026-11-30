"""Environment-driven configuration for the Flask backend."""

from __future__ import annotations

import os
from pathlib import Path

from dotenv import load_dotenv

BACKEND_DIR = Path(__file__).resolve().parent
PROJECT_ROOT = BACKEND_DIR.parent

load_dotenv(BACKEND_DIR / ".env")


def _resolve(value: str) -> Path:
    path = Path(value)
    return path if path.is_absolute() else (PROJECT_ROOT / path).resolve()


MODEL_PATH = _resolve(
    os.getenv("MODEL_PATH", "notebooks/artifacts/models/efficientnet_v2_m_best.pth")
)
DATABASE_PATH = _resolve(os.getenv("DATABASE_PATH", "backend/data/history.db"))

DEVICE = os.getenv("DEVICE", "auto")
TOP_K = int(os.getenv("TOP_K", "3"))
MIN_CONFIDENCE = float(os.getenv("MIN_CONFIDENCE", "0.05"))
MAX_CONTENT_LENGTH = int(os.getenv("MAX_UPLOAD_MB", "5")) * 1024 * 1024

CORS_ORIGINS = [
    origin.strip()
    for origin in os.getenv("CORS_ORIGINS", "http://localhost:5173").split(",")
    if origin.strip()
]

GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "").strip()
GEMINI_MODEL = os.getenv("GEMINI_MODEL", "gemini-3.5-flash-lite")
