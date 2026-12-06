"""Backbone factory, freezing helpers and checkpoint I/O."""

from __future__ import annotations

import math
from pathlib import Path

import torch
from torch import nn
from torchvision.models import (
    EfficientNet_V2_L_Weights,
    EfficientNet_V2_M_Weights,
    EfficientNet_V2_S_Weights,
    efficientnet_v2_l,
    efficientnet_v2_m,
    efficientnet_v2_s,
)

from .config import CLASS_NAMES, DROPOUT, MODEL_NAME, NUM_CLASSES

MODEL_SPECS = {
    "efficientnet_v2_s": (efficientnet_v2_s, EfficientNet_V2_S_Weights.IMAGENET1K_V1),
    "efficientnet_v2_m": (efficientnet_v2_m, EfficientNet_V2_M_Weights.IMAGENET1K_V1),
    "efficientnet_v2_l": (efficientnet_v2_l, EfficientNet_V2_L_Weights.IMAGENET1K_V1),
}


def build_model(
    num_classes: int = NUM_CLASSES,
    dropout: float = DROPOUT,
    pretrained: bool = True,
    model_name: str = MODEL_NAME,
) -> nn.Module:
    """ImageNet-initialised EfficientNetV2 backbone with a dropout + linear head."""
    if model_name not in MODEL_SPECS:
        raise ValueError(
            f"unsupported model_name {model_name!r}; expected one of {sorted(MODEL_SPECS)}"
        )
    builder, weights_enum = MODEL_SPECS[model_name]
    weights = weights_enum if pretrained else None
    model = builder(weights=weights)

    in_features = model.classifier[1].in_features
    model.classifier = nn.Sequential(
        nn.Dropout(p=dropout),
        nn.Linear(in_features, num_classes),
    )
    return model


def set_batchnorm_eval(model: nn.Module) -> None:
    """Force BatchNorm into eval mode.

    requires_grad=False does not stop BatchNorm from updating its running
    statistics, which silently corrupts validation metrics during fine-tuning.
    """
    for module in model.modules():
        if isinstance(module, nn.modules.batchnorm._BatchNorm):
            module.eval()


def freeze_backbone(model: nn.Module) -> None:
    """Phase 1: only the classifier head is trainable."""
    for parameter in model.features.parameters():
        parameter.requires_grad = False
    for parameter in model.classifier.parameters():
        parameter.requires_grad = True
    set_batchnorm_eval(model)


def unfreeze_top_blocks(model: nn.Module, fraction: float = 0.2) -> int:
    """Phase 2: unfreeze the last blocks of the backbone.

    BatchNorm affine parameters stay frozen and every BatchNorm module stays in
    eval mode, so the pretrained running statistics are preserved.
    """
    for parameter in model.features.parameters():
        parameter.requires_grad = False

    blocks = list(model.features.children())
    n_blocks = max(1, math.ceil(len(blocks) * fraction))
    for block in blocks[-n_blocks:]:
        for parameter in block.parameters():
            parameter.requires_grad = True

    for module in model.features.modules():
        if isinstance(module, nn.modules.batchnorm._BatchNorm):
            for parameter in module.parameters():
                parameter.requires_grad = False
            module.eval()

    for parameter in model.classifier.parameters():
        parameter.requires_grad = True

    return n_blocks


def trainable_parameter_count(model: nn.Module) -> int:
    return sum(parameter.numel() for parameter in model.parameters() if parameter.requires_grad)


def total_parameter_count(model: nn.Module) -> int:
    return sum(parameter.numel() for parameter in model.parameters())


def save_checkpoint(model: nn.Module, path: Path, metadata: dict) -> Path:
    """Save weights plus the metadata needed to rebuild the model later."""
    path = Path(path)
    path.parent.mkdir(parents=True, exist_ok=True)
    raw_model = getattr(model, "_orig_mod", model)
    torch.save({"model_state": raw_model.state_dict(), "metadata": metadata}, path)
    return path


def load_checkpoint(
    path: Path,
    device: str | torch.device = "cpu",
    pretrained: bool = False,
) -> tuple[nn.Module, dict]:
    """Rebuild the architecture from metadata and load the weights."""
    path = Path(path)
    if not path.is_file():
        raise FileNotFoundError(f"checkpoint not found: {path}")

    payload = torch.load(path, map_location=device, weights_only=True)
    metadata = payload.get("metadata", {})
    class_names = metadata.get("class_names", list(CLASS_NAMES))

    saved_model = metadata.get("model_name", MODEL_NAME)
    if saved_model != MODEL_NAME:
        raise ValueError(
            f"checkpoint was trained with {saved_model}, but config uses {MODEL_NAME}; "
            "retrain or change MODEL_NAME"
        )

    model = build_model(
        num_classes=len(class_names),
        dropout=metadata.get("dropout", DROPOUT),
        pretrained=pretrained,
        model_name=saved_model,
    )
    model.load_state_dict(payload["model_state"])
    model.to(device)
    model.eval()
    return model, metadata
