"""EfficientNetV2-M inference loaded from a training checkpoint."""

from __future__ import annotations

import time
from io import BytesIO
from pathlib import Path
from threading import Lock

import torch
from PIL import Image, ImageOps, UnidentifiedImageError
from torch import nn
from torchvision import transforms as T
from torchvision.models import efficientnet_v2_m

from .catalog import display_name

IMAGENET_MEAN = (0.485, 0.456, 0.406)
IMAGENET_STD = (0.229, 0.224, 0.225)

MAX_PIXELS = 40_000_000


class InvalidImage(ValueError):
    """Raised when the uploaded bytes cannot be decoded as an image."""


class Predictor:
    def __init__(self, checkpoint_path: Path, device: str = "auto") -> None:
        if device == "auto":
            device = "cuda" if torch.cuda.is_available() else "cpu"
        self.device = torch.device(device)

        payload = torch.load(checkpoint_path, map_location="cpu", weights_only=True)
        metadata = payload.get("metadata", {})
        self.class_names: list[str] = list(metadata["class_names"])
        self.model_name: str = metadata.get("model_name", "efficientnet_v2_m")
        self.image_size = int(metadata.get("image_size", 224))
        dropout = float(metadata.get("dropout", 0.3))

        model = efficientnet_v2_m(weights=None)
        in_features = model.classifier[1].in_features
        model.classifier = nn.Sequential(
            nn.Dropout(p=dropout),
            nn.Linear(in_features, len(self.class_names)),
        )
        model.load_state_dict(payload["model_state"])
        model.to(self.device).eval()
        self.model = model

        self.transform = T.Compose(
            [
                T.Resize(self.image_size),
                T.CenterCrop(self.image_size),
                T.ToTensor(),
                T.Normalize(mean=IMAGENET_MEAN, std=IMAGENET_STD),
            ]
        )
        self._lock = Lock()
        self._warmup()

    def _warmup(self) -> None:
        dummy = torch.zeros(
            1, 3, self.image_size, self.image_size, device=self.device
        )
        with torch.inference_mode():
            self.model(dummy)

    def _prepare(self, image_bytes: bytes) -> torch.Tensor:
        try:
            with Image.open(BytesIO(image_bytes)) as image:
                if image.width * image.height > MAX_PIXELS:
                    raise InvalidImage("image dimensions are too large")
                image = ImageOps.exif_transpose(image).convert("RGB")
                return self.transform(image)
        except (UnidentifiedImageError, OSError) as exc:
            raise InvalidImage("invalid image file") from exc

    def predict(
        self,
        image_bytes: bytes,
        top_k: int = 3,
        min_confidence: float = 0.05,
    ) -> tuple[list[dict], float]:
        tensor = self._prepare(image_bytes).unsqueeze(0).to(self.device)

        started = time.perf_counter()
        with self._lock, torch.inference_mode():
            logits = self.model(tensor)
            # float64 keeps very high probabilities from collapsing to exactly 1.0.
            probabilities = torch.softmax(logits.double(), dim=1)[0]
        elapsed_ms = (time.perf_counter() - started) * 1000

        k = max(1, min(top_k, len(self.class_names)))
        values, indices = probabilities.topk(k)

        results = []
        for confidence, index in zip(values.tolist(), indices.tolist()):
            if confidence < min_confidence:
                continue
            class_name_raw = self.class_names[index]
            results.append(
                {
                    "class_name_raw": class_name_raw,
                    "class_name": display_name(class_name_raw),
                    # Full precision; the client decides how many decimals to show.
                    "confidence": float(confidence),
                }
            )

        return results, round(elapsed_ms, 2)
