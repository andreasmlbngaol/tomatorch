"""HTTP routes for prediction, history and disease information."""

from __future__ import annotations

from io import BytesIO
from uuid import uuid4

from flask import (
    Blueprint,
    Response,
    current_app,
    jsonify,
    request,
    send_file,
    stream_with_context,
)

from . import config, db, gemini
from .catalog import CATALOG, risk_for
from .inference import InvalidImage

api = Blueprint("api", __name__, url_prefix="/api")


@api.get("/health")
def health():
    predictor = current_app.config["PREDICTOR"]
    return jsonify(
        {
            "status": "ok",
            "model": predictor.model_name,
            "classes": len(predictor.class_names),
            "device": str(predictor.device),
        }
    )


@api.post("/predict")
def predict():
    file = request.files.get("image")
    if file is None or not file.filename:
        return jsonify({"error": "No image uploaded"}), 400

    if file.mimetype and not file.mimetype.startswith("image/"):
        return jsonify({"error": "Only image files are allowed"}), 415

    image_bytes = file.read()
    if not image_bytes:
        return jsonify({"error": "Empty image"}), 400

    predictor = current_app.config["PREDICTOR"]
    try:
        predictions, elapsed_ms = predictor.predict(
            image_bytes,
            top_k=config.TOP_K,
            min_confidence=config.MIN_CONFIDENCE,
        )
    except InvalidImage:
        return jsonify({"error": "Invalid image file"}), 400

    if not predictions:
        return jsonify({"error": "No prediction above the confidence threshold"}), 422

    prediction_id = uuid4().hex
    db.save_prediction(
        prediction_id,
        image_bytes,
        file.mimetype or "image/jpeg",
        predictions,
        elapsed_ms,
    )

    return jsonify(
        {
            "id": prediction_id,
            "imageUrl": f"/api/uploads/{prediction_id}",
            "predictions": predictions,
            "inferenceTimeMs": elapsed_ms,
            "risk": risk_for(predictions[0]["class_name"]),
        }
    )


@api.get("/predict/history")
def history():
    return jsonify(db.list_predictions())


@api.get("/predict/history/<prediction_id>")
def history_detail(prediction_id: str):
    item = db.get_prediction(prediction_id)
    if item is None:
        return jsonify({"error": "Prediction not found"}), 404
    return jsonify(item)


@api.get("/uploads/<prediction_id>")
def upload(prediction_id: str):
    stored = db.get_image(prediction_id)
    if stored is None:
        return jsonify({"error": "Image not found"}), 404
    image_bytes, mime = stored
    return send_file(BytesIO(image_bytes), mimetype=mime, max_age=3600)


def _stream_gemini(prompt, prediction_id: str, field: str) -> Response:
    logger = current_app.logger

    def generate():
        parts: list[str] = []
        buffer = ""
        saved = False

        def save() -> None:
            nonlocal saved
            if saved or not parts:
                return
            saved = True
            try:
                db.update_text(prediction_id, field, "".join(parts))
            except Exception:
                logger.exception("failed to save %s", field)

        try:
            for chunk in prompt:
                parts.append(chunk)
                buffer += chunk
                lines = buffer.split("\n")
                buffer = lines.pop()
                for line in lines:
                    yield f"data: {line}\n\n"

            if buffer:
                yield f"data: {buffer}\n\n"

            save()
            yield "data: [DONE]\n\n"
        except Exception:
            logger.exception("Gemini stream failed")
            save()
            yield "data: [DONE]\n\n"
        finally:
            save()

    return Response(
        stream_with_context(generate()),
        mimetype="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "X-Accel-Buffering": "no",
            "Connection": "keep-alive",
        },
    )


@api.get("/predict/describe")
def describe():
    disease = request.args.get("disease", "").strip()
    prediction_id = request.args.get("predictionId", "").strip()

    if not disease:
        return jsonify({"error": "disease query param is required"}), 400
    if not prediction_id:
        return jsonify({"error": "predictionId query param is required"}), 400
    if db.get_prediction(prediction_id) is None:
        return jsonify({"error": "Prediction not found"}), 404
    if not gemini.is_configured():
        return jsonify({"error": "GEMINI_API_KEY is not configured"}), 503

    return _stream_gemini(gemini.describe(disease), prediction_id, "description")


@api.get("/predict/treatment")
def treatment():
    disease = request.args.get("disease", "").strip()
    prediction_id = request.args.get("predictionId", "").strip()

    if not disease:
        return jsonify({"error": "disease query param is required"}), 400
    if not prediction_id:
        return jsonify({"error": "predictionId query param is required"}), 400
    if db.get_prediction(prediction_id) is None:
        return jsonify({"error": "Prediction not found"}), 404
    if not gemini.is_configured():
        return jsonify({"error": "GEMINI_API_KEY is not configured"}), 503

    return _stream_gemini(gemini.treatment(disease), prediction_id, "treatment")


@api.get("/diseases")
def diseases():
    return jsonify(
        [
            {
                "raw_name": raw_name,
                "name": entry["name"],
                "description": entry["description"],
                "risk": entry["risk"],
            }
            for raw_name, entry in CATALOG.items()
        ]
    )


@api.get("/diseases/<raw_name>")
def disease(raw_name: str):
    entry = CATALOG.get(raw_name)
    if entry is None:
        return jsonify({"error": "Unknown disease"}), 404
    return jsonify({"raw_name": raw_name, **entry})
