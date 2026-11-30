"""Generic helpers: reproducibility, device selection, JSON and split loading."""

from __future__ import annotations

import json
import random
from pathlib import Path
from typing import Any

import numpy as np
import polars as pl
import torch

from .config import CLASS_NAMES, CLASS_TO_INDEX, DATASET_ROOT, SEED, SPLITS_PATH


def set_seed(seed: int = SEED, deterministic: bool = False) -> None:
    """Seed Python, NumPy and Torch.

    deterministic=True also forces cuDNN into deterministic mode. It is slower,
    so training keeps it off and accepts small run-to-run differences.
    """
    random.seed(seed)
    np.random.seed(seed)
    torch.manual_seed(seed)
    torch.cuda.manual_seed_all(seed)

    torch.backends.cudnn.deterministic = deterministic
    torch.backends.cudnn.benchmark = not deterministic


def get_device() -> torch.device:
    if torch.cuda.is_available():
        return torch.device("cuda")
    if torch.backends.mps.is_available():
        return torch.device("mps")
    return torch.device("cpu")


def describe_device(device: torch.device) -> str:
    if device.type == "cuda":
        props = torch.cuda.get_device_properties(device)
        return f"cuda · {props.name} · {props.total_memory / 1024**3:.1f} GiB"
    return str(device)


def _json_default(value: Any):
    if isinstance(value, (np.integer,)):
        return int(value)
    if isinstance(value, (np.floating,)):
        return float(value)
    if isinstance(value, np.ndarray):
        return value.tolist()
    if isinstance(value, Path):
        return str(value)
    raise TypeError(f"not JSON serialisable: {type(value)!r}")


def save_json(payload: Any, path: Path) -> Path:
    path = Path(path)
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(payload, indent=2, default=_json_default))
    return path


def load_json(path: Path) -> Any:
    return json.loads(Path(path).read_text())


def load_splits(path: Path = SPLITS_PATH) -> pl.DataFrame:
    """Read splits.csv and add the absolute path plus the class index."""
    frame = pl.read_csv(path)
    missing = {"path", "class_name", "split"} - set(frame.columns)
    if missing:
        raise ValueError(f"splits file is missing columns: {sorted(missing)}")

    unknown = set(frame["class_name"].unique().to_list()) - set(CLASS_NAMES)
    if unknown:
        raise ValueError(f"unknown classes in splits file: {sorted(unknown)}")

    return frame.with_columns(
        pl.concat_str([pl.lit(str(DATASET_ROOT) + "/"), pl.col("path")]).alias("filepath"),
        pl.col("class_name")
        .replace_strict(CLASS_TO_INDEX, return_dtype=pl.Int64)
        .alias("class_index"),
    )


def counts_by_class(frame: pl.DataFrame) -> dict[str, int]:
    """Per-class counts in the canonical class order, including empty classes."""
    summary = frame.group_by("class_name").len()
    counts = dict(zip(summary["class_name"].to_list(), summary["len"].to_list()))
    return {name: int(counts.get(name, 0)) for name in CLASS_NAMES}


def imbalance_ratio(counts: dict[str, int]) -> float:
    values = [int(value) for value in counts.values() if value]
    if not values:
        return 0.0
    return max(values) / min(values)


def class_weights(counts: dict[str, int]) -> dict[str, float]:
    """N / (K * n_c), the inverse-frequency weighting for CrossEntropyLoss.

    Rare classes get a larger weight so the loss stops ignoring them. Weights are
    not renormalised: with balanced classes every weight is 1, and the mean grows
    above 1 as the imbalance gets worse.
    """
    total = sum(int(value) for value in counts.values())
    if total == 0:
        raise ValueError("cannot compute class weights from an empty split")

    weights = {}
    for name in CLASS_NAMES:
        count = int(counts.get(name, 0))
        weights[name] = total / (len(CLASS_NAMES) * count) if count else 0.0
    return weights


def section(title: str) -> None:
    print(f"\n{'=' * 72}\n{title}\n{'=' * 72}")
