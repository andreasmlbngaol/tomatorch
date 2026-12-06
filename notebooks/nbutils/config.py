"""Single source of truth for paths, class order and image constants."""

from __future__ import annotations

from pathlib import Path

# notebooks/nbutils/config.py -> notebooks/ -> project root
NOTEBOOKS_DIR = Path(__file__).resolve().parents[1]
PROJECT_ROOT = NOTEBOOKS_DIR.parent

DATA_DIR = PROJECT_ROOT / "data"
DATASET_ROOT = DATA_DIR / "PlantVillage-Dataset"
DATASET_COLOR_DIR = DATASET_ROOT / "raw" / "color"

SPLITS_PATH = DATA_DIR / "splits.csv"
BALANCED_TRAIN_PATH = DATA_DIR / "train_balanced.csv"
CLASS_WEIGHTS_PATH = DATA_DIR / "class_weights.json"
IMAGE_STATS_PATH = DATA_DIR / "image_stats.csv"
DATASET_REPORT_PATH = DATA_DIR / "dataset_report.json"

ARTIFACTS_DIR = NOTEBOOKS_DIR / "artifacts"
MODELS_DIR = ARTIFACTS_DIR / "models"
FIGURES_DIR = ARTIFACTS_DIR / "figures"
REPORTS_DIR = ARTIFACTS_DIR / "reports"

HISTORY_PATH = ARTIFACTS_DIR / "history.json"
TRAINING_CONFIG_PATH = ARTIFACTS_DIR / "training_config.json"
TEST_METRICS_PATH = REPORTS_DIR / "test_metrics.json"

# Exact folder names from PlantVillage raw/color, in ASCII order. The position
# defines the model's output index, so this order must never change between
# training and inference.
CLASS_NAMES: tuple[str, ...] = (
    "Tomato___Bacterial_spot",
    "Tomato___Early_blight",
    "Tomato___Late_blight",
    "Tomato___Leaf_Mold",
    "Tomato___Septoria_leaf_spot",
    "Tomato___Spider_mites Two-spotted_spider_mite",
    "Tomato___Target_Spot",
    "Tomato___Tomato_Yellow_Leaf_Curl_Virus",
    "Tomato___Tomato_mosaic_virus",
    "Tomato___healthy",
)

NUM_CLASSES = len(CLASS_NAMES)
CLASS_TO_INDEX = {name: index for index, name in enumerate(CLASS_NAMES)}

CLASS_DISPLAY_NAMES: dict[str, str] = {
    "Tomato___Bacterial_spot": "Bacterial Spot",
    "Tomato___Early_blight": "Early Blight",
    "Tomato___Late_blight": "Late Blight",
    "Tomato___Leaf_Mold": "Leaf Mold",
    "Tomato___Septoria_leaf_spot": "Septoria Leaf Spot",
    "Tomato___Spider_mites Two-spotted_spider_mite": "Spider Mites (Two-spotted)",
    "Tomato___Target_Spot": "Target Spot",
    "Tomato___Tomato_Yellow_Leaf_Curl_Virus": "Yellow Leaf Curl Virus",
    "Tomato___Tomato_mosaic_virus": "Tomato Mosaic Virus",
    "Tomato___healthy": "Healthy",
}

DISPLAY_NAMES: tuple[str, ...] = tuple(CLASS_DISPLAY_NAMES[name] for name in CLASS_NAMES)

HEALTHY_CLASS = "Tomato___healthy"

# Swapping the backbone only requires changing this one value; the factory in
# nbutils.models knows how to build the matching architecture.
MODEL_NAME = "efficientnet_v2_l"
DROPOUT = 0.3

# PlantVillage raw/color images are natively 256x256, and 256 is Tensor-Core-
# friendly (multiple of 32) without wasting compute upscaling past native resolution.
IMAGE_SIZE = 256

# torchvision's EfficientNetV2-L IMAGENET1K_V1 weights use [-1, 1] normalisation
# (mean=0.5, std=0.5), whereas V2-S and V2-M use standard ImageNet stats.
MODEL_NORMALIZATION: dict[
    str, tuple[tuple[float, float, float], tuple[float, float, float]]
] = {
    "efficientnet_v2_s": ((0.485, 0.456, 0.406), (0.229, 0.224, 0.225)),
    "efficientnet_v2_m": ((0.485, 0.456, 0.406), (0.229, 0.224, 0.225)),
    "efficientnet_v2_l": ((0.5, 0.5, 0.5), (0.5, 0.5, 0.5)),
}
IMAGENET_MEAN, IMAGENET_STD = MODEL_NORMALIZATION.get(
    MODEL_NAME,
    ((0.485, 0.456, 0.406), (0.229, 0.224, 0.225)),
)

SEED = 42
SPLIT_RATIOS = {"train": 0.8, "val": 0.1, "test": 0.1}

# Train split is undersampled to this ratio in the EDA simulation only.
TARGET_IR = 2.0
# Laplacian variance below this value is reported as blurry.
BLUR_THRESHOLD = 50.0

DATASET_REPO = "https://github.com/spMohanty/PlantVillage-Dataset"
DATASET_SUBDIR = "raw/color"
IMAGE_EXTENSIONS = (".jpg", ".jpeg", ".png")


def display_name(class_name: str) -> str:
    return CLASS_DISPLAY_NAMES.get(class_name, class_name.replace("_", " ").strip())


def checkpoint_path(kind: str = "best") -> Path:
    """Checkpoint for the configured backbone: best, phase1_best, phase2_best."""
    return MODELS_DIR / f"{MODEL_NAME}_{kind}.pth"


def ensure_dirs() -> None:
    """Create the artifact folders the notebooks write into."""
    for path in (MODELS_DIR, FIGURES_DIR, REPORTS_DIR):
        path.mkdir(parents=True, exist_ok=True)
