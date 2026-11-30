"""API tests. They load the real checkpoint once per session."""

from __future__ import annotations

import io

import pytest
from PIL import Image

from backend.catalog import CATALOG


@pytest.fixture(scope="session")
def app(tmp_path_factory):
    from backend import config

    config.DATABASE_PATH = tmp_path_factory.mktemp("db") / "test.db"

    from backend.app import create_app

    application = create_app()
    application.config.update(TESTING=True)
    return application


@pytest.fixture(scope="session")
def client(app):
    return app.test_client()


@pytest.fixture(scope="session")
def sample_image() -> bytes:
    buffer = io.BytesIO()
    Image.new("RGB", (256, 256), (90, 140, 70)).save(buffer, format="JPEG")
    return buffer.getvalue()


@pytest.fixture(scope="session")
def prediction(client, sample_image) -> dict:
    response = client.post(
        "/api/predict",
        data={"image": (io.BytesIO(sample_image), "leaf.jpg")},
        content_type="multipart/form-data",
    )
    assert response.status_code == 200
    return response.get_json()


def test_health(client):
    body = client.get("/api/health").get_json()
    assert body["status"] == "ok"
    assert body["classes"] == 10
    assert body["model"] == "efficientnet_v2_m"


def test_catalog_matches_checkpoint(app):
    assert set(app.config["PREDICTOR"].class_names) == set(CATALOG)


def test_predict_requires_image(client):
    assert client.post("/api/predict").status_code == 400


def test_predict_rejects_non_image(client):
    response = client.post(
        "/api/predict",
        data={"image": (io.BytesIO(b"hello"), "notes.txt")},
        content_type="multipart/form-data",
    )
    assert response.status_code == 415


def test_predict_rejects_broken_image(client):
    response = client.post(
        "/api/predict",
        data={"image": (io.BytesIO(b"not an image"), "leaf.jpg")},
        content_type="multipart/form-data",
    )
    assert response.status_code == 400


def test_predict_returns_sorted_predictions(prediction):
    predictions = prediction["predictions"]
    assert 1 <= len(predictions) <= 3
    confidences = [item["confidence"] for item in predictions]
    assert confidences == sorted(confidences, reverse=True)
    assert all(item["class_name_raw"] in CATALOG for item in predictions)
    assert prediction["risk"]["level"] in {"high", "medium", "low", "none"}


def test_history_lists_prediction(client, prediction):
    history = client.get("/api/predict/history").get_json()
    assert any(item["id"] == prediction["id"] for item in history)


def test_history_detail(client, prediction):
    response = client.get(f"/api/predict/history/{prediction['id']}")
    assert response.status_code == 200
    assert response.get_json()["id"] == prediction["id"]


def test_history_detail_missing(client):
    assert client.get("/api/predict/history/unknown").status_code == 404


def test_upload_returns_original_image(client, prediction, sample_image):
    response = client.get(f"/api/uploads/{prediction['id']}")
    assert response.status_code == 200
    assert response.mimetype == "image/jpeg"
    assert response.data == sample_image


def test_describe_requires_prediction_id(client):
    response = client.get("/api/predict/describe?disease=Early%20Blight")
    assert response.status_code == 400


def test_describe_unknown_prediction(client):
    response = client.get(
        "/api/predict/describe?disease=Early%20Blight&predictionId=unknown"
    )
    assert response.status_code == 404


def test_describe_without_api_key(client, prediction, monkeypatch):
    from backend import config

    monkeypatch.setattr(config, "GEMINI_API_KEY", "")
    response = client.get(
        f"/api/predict/describe?disease=Early%20Blight&predictionId={prediction['id']}"
    )
    assert response.status_code == 503


def test_describe_streams_and_saves(client, prediction, monkeypatch):
    from backend import config, gemini

    monkeypatch.setattr(config, "GEMINI_API_KEY", "test-key")
    monkeypatch.setattr(
        gemini,
        "describe",
        lambda disease: iter(["## Penyebab\n", "* Jamur\n"]),
    )

    response = client.get(
        f"/api/predict/describe?disease=Early%20Blight&predictionId={prediction['id']}"
    )
    assert response.status_code == 200
    assert response.mimetype == "text/event-stream"

    body = response.data.decode()
    assert "data: ## Penyebab" in body
    assert "data: [DONE]" in body

    detail = client.get(f"/api/predict/history/{prediction['id']}").get_json()
    assert detail["description"] == "## Penyebab\n* Jamur\n"
