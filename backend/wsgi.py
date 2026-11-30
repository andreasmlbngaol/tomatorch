"""WSGI entrypoint. Run with: python -m backend.wsgi"""

from __future__ import annotations

import logging
import os

from .app import create_app

logging.basicConfig(
    level=logging.INFO,
    format="[%(asctime)s] %(levelname)s %(name)s: %(message)s",
)

app = create_app()

if __name__ == "__main__":
    app.run(
        host="0.0.0.0",
        port=int(os.getenv("PORT", "5000")),
        debug=False,
    )
