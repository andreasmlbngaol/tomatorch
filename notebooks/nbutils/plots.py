"""Plotting helpers reused by more than one notebook."""

from __future__ import annotations

from pathlib import Path

import matplotlib.pyplot as plt
import numpy as np
import seaborn as sns
import torch

from .config import CLASS_NAMES, IMAGENET_MEAN, IMAGENET_STD, display_name


def denormalize(
    tensor: torch.Tensor,
    mean: tuple[float, float, float] = IMAGENET_MEAN,
    std: tuple[float, float, float] = IMAGENET_STD,
) -> np.ndarray:
    """ImageNet-normalised CHW tensor -> HWC float array in [0, 1]."""
    image = tensor.detach().cpu().numpy().transpose(1, 2, 0)
    image = image * np.array(std) + np.array(mean)
    return np.clip(image, 0.0, 1.0)


def show_image_grid(
    images: list[np.ndarray],
    titles: list[str] | None = None,
    title_colors: list[str] | None = None,
    ncols: int = 4,
    suptitle: str | None = None,
) -> plt.Figure:
    nrows = int(np.ceil(len(images) / ncols))
    fig, axes = plt.subplots(
        nrows,
        ncols,
        figsize=(3.2 * ncols, 3.6 * nrows),
        constrained_layout=True,
    )
    fig.get_layout_engine().set(h_pad=0.15, w_pad=0.05)
    axes = np.atleast_1d(axes).ravel()

    for ax, image in zip(axes, images):
        ax.imshow(image)
        ax.axis("off")

    if titles:
        for ax, title, color in zip(
            axes, titles, title_colors or ["black"] * len(titles)
        ):
            ax.set_title(title, fontsize=9, color=color)

    for ax in axes[len(images) :]:
        ax.axis("off")

    if suptitle:
        fig.suptitle(suptitle, fontsize=12)
    return fig


def plot_class_distribution(
    counts: dict[str, int],
    title: str = "Class distribution",
    ax: plt.Axes | None = None,
) -> plt.Axes:
    labels = [display_name(name) for name in CLASS_NAMES if name in counts]
    values = [counts[name] for name in CLASS_NAMES if name in counts]

    ax = ax or plt.subplots(figsize=(10, 4.5))[1]
    sns.barplot(x=labels, y=values, hue=labels, palette="viridis", legend=False, ax=ax)
    ax.set_title(title)
    ax.set_ylabel("images")
    ax.tick_params(axis="x", rotation=40)
    for label in ax.get_xticklabels():
        label.set_horizontalalignment("right")
    for patch, value in zip(ax.patches, values):
        ax.annotate(
            f"{int(value):,}",
            (patch.get_x() + patch.get_width() / 2, patch.get_height()),
            ha="center",
            va="bottom",
            fontsize=8,
        )
    return ax


def plot_history(
    history: dict,
    phase_boundary: int | None = None,
    best_epoch: int | None = None,
    save_path: Path | None = None,
) -> plt.Figure:
    """Loss / accuracy / macro-F1 / learning rate over the epochs seen so far."""
    epochs = history["epoch"]
    fig, axes = plt.subplots(2, 2, figsize=(13, 8))

    panels = [
        (axes[0, 0], "loss", "val_loss", "Loss"),
        (axes[0, 1], "accuracy", "val_accuracy", "Accuracy"),
        (axes[1, 0], "val_macro_f1", None, "Validation macro-F1"),
        (axes[1, 1], "lr", None, "Learning rate"),
    ]

    for ax, train_key, val_key, title in panels:
        if train_key in history:
            ax.plot(epochs, history[train_key], marker="o", ms=3, label=train_key)
        if val_key and val_key in history:
            ax.plot(epochs, history[val_key], marker="o", ms=3, label=val_key)
        ax.set_title(title)
        ax.set_xlabel("epoch")
        ax.grid(alpha=0.3)
        if val_key:
            ax.legend()

    axes[1, 1].set_yscale("log")

    for ax in axes.ravel():
        if phase_boundary:
            ax.axvline(phase_boundary, color="grey", ls="--", lw=1, label="fine-tune")
        if best_epoch:
            ax.axvline(best_epoch, color="crimson", ls=":", lw=1.2, label="best")

    fig.tight_layout()
    if save_path:
        Path(save_path).parent.mkdir(parents=True, exist_ok=True)
        fig.savefig(save_path, dpi=150, bbox_inches="tight")
    return fig


def plot_confusion_matrix(
    matrix: np.ndarray,
    labels: list[str],
    normalize: bool = False,
    title: str = "Confusion matrix",
    ax: plt.Axes | None = None,
    save_path: Path | None = None,
) -> plt.Axes:
    if normalize:
        row_sums = matrix.sum(axis=1, keepdims=True)
        matrix = np.divide(
            matrix, row_sums, out=np.zeros_like(matrix, dtype=float), where=row_sums > 0
        )

    ax = ax or plt.subplots(figsize=(9, 7))[1]
    sns.heatmap(
        matrix,
        annot=True,
        fmt=".2f" if normalize else "d",
        cmap="Blues",
        xticklabels=labels,
        yticklabels=labels,
        cbar=not normalize,
        ax=ax,
    )
    ax.set_xlabel("predicted")
    ax.set_ylabel("actual")
    ax.set_title(title)
    ax.tick_params(axis="x", rotation=40)
    for label in ax.get_xticklabels():
        label.set_horizontalalignment("right")

    if save_path:
        Path(save_path).parent.mkdir(parents=True, exist_ok=True)
        ax.figure.savefig(save_path, dpi=150, bbox_inches="tight")
    return ax


def plot_similarity_heatmap(
    matrix: np.ndarray,
    labels: list[str],
    title: str = "Cosine similarity of class-mean images",
    ax: plt.Axes | None = None,
) -> plt.Axes:
    ax = ax or plt.subplots(figsize=(9, 7))[1]
    sns.heatmap(
        matrix,
        annot=True,
        fmt=".2f",
        cmap="coolwarm",
        vmin=-1,
        vmax=1,
        xticklabels=labels,
        yticklabels=labels,
        ax=ax,
    )
    ax.set_title(title)
    ax.tick_params(axis="x", rotation=40)
    for label in ax.get_xticklabels():
        label.set_horizontalalignment("right")
    return ax
