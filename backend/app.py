"""Flask application factory."""

from __future__ import annotations

from flask import Flask, jsonify
from flask_cors import CORS
from werkzeug.exceptions import HTTPException

from . import config, db
from .catalog import CATALOG
from .inference import Predictor
from .routes import api


def create_app() -> Flask:
    app = Flask(__name__)
    app.config["MAX_CONTENT_LENGTH"] = config.MAX_CONTENT_LENGTH
    app.json.sort_keys = False

    CORS(app, resources={r"/api/*": {"origins": config.CORS_ORIGINS}})

    predictor = Predictor(config.MODEL_PATH, config.DEVICE)
    missing = [name for name in predictor.class_names if name not in CATALOG]
    if missing:
        raise RuntimeError(f"checkpoint classes missing from catalog: {missing}")
    app.config["PREDICTOR"] = predictor

    db.init_db()
    app.register_blueprint(api)

    @app.errorhandler(HTTPException)
    def http_error(exc: HTTPException):
        if exc.code == 413:
            limit = config.MAX_CONTENT_LENGTH // (1024 * 1024)
            return jsonify({"error": f"Image exceeds {limit} MB"}), 413
        return jsonify({"error": exc.description}), exc.code or 500

    @app.errorhandler(Exception)
    def unhandled(exc: Exception):
        app.logger.exception("Unhandled error")
        return jsonify({"error": "Internal server error"}), 500

    return app
