"""Transforms, dataset and dataloaders shared by training, evaluation and inference."""

from __future__ import annotations

from concurrent.futures import ThreadPoolExecutor
from io import BytesIO
from pathlib import Path

import polars as pl
import torch
from PIL import Image
from torch.utils.data import DataLoader, Dataset
from torchvision import transforms as T

from .config import IMAGE_SIZE, IMAGENET_MEAN, IMAGENET_STD, SEED


def build_train_transform(image_size: int = IMAGE_SIZE) -> T.Compose:
    """Light augmentation that keeps the leaf framing close to the original."""
    return T.Compose(
        [
            T.RandomResizedCrop(image_size, scale=(0.8, 1.0), ratio=(0.9, 1.11)),
            T.RandomHorizontalFlip(),
            T.RandomRotation(degrees=15),
            T.ColorJitter(brightness=0.1, contrast=0.1, saturation=0.1),
            T.ToTensor(),
            T.Normalize(mean=IMAGENET_MEAN, std=IMAGENET_STD),
        ]
    )


def build_eval_transform(image_size: int = IMAGE_SIZE) -> T.Compose:
    """Deterministic transform; must stay identical for val, test and inference."""
    return T.Compose(
        [
            T.Resize(image_size),
            T.CenterCrop(image_size),
            T.ToTensor(),
            T.Normalize(mean=IMAGENET_MEAN, std=IMAGENET_STD),
        ]
    )


class TomatoLeafDataset(Dataset):
    """Leaf images from a split dataframe, labelled by class index."""

    def __init__(
        self,
        frame: pl.DataFrame,
        transform=None,
        cache_in_ram: bool = False,
    ) -> None:
        if frame.is_empty():
            raise ValueError("empty dataframe")
        self.paths = frame["filepath"].to_list()
        self.labels = frame["class_index"].to_list()
        self.transform = transform
        self._cached_bytes: list[bytes] | None = None

        if cache_in_ram:
            with ThreadPoolExecutor(max_workers=16) as pool:
                self._cached_bytes = list(
                    pool.map(lambda p: Path(p).read_bytes(), self.paths)
                )

    def __len__(self) -> int:
        return len(self.paths)

    def __getitem__(self, index: int):
        source = (
            BytesIO(self._cached_bytes[index])
            if self._cached_bytes is not None
            else self.paths[index]
        )
        with Image.open(source) as image:
            image = image.convert("RGB")
            if self.transform is not None:
                image = self.transform(image)
        return image, self.labels[index]


def build_eval_loader(
    frame: pl.DataFrame,
    batch_size: int = 32,
    num_workers: int = 4,
    cache_in_ram: bool = False,
    prefetch_factor: int = 4,
) -> DataLoader:
    """Deterministic loader for validation, test and inference."""
    kwargs: dict = {}
    if num_workers > 0:
        kwargs["prefetch_factor"] = prefetch_factor

    return DataLoader(
        TomatoLeafDataset(frame, build_eval_transform(), cache_in_ram=cache_in_ram),
        batch_size=batch_size,
        shuffle=False,
        num_workers=num_workers,
        pin_memory=torch.cuda.is_available(),
        persistent_workers=num_workers > 0,
        **kwargs,
    )


def build_dataloaders(
    train_frame: pl.DataFrame,
    val_frame: pl.DataFrame | None = None,
    test_frame: pl.DataFrame | None = None,
    batch_size: int = 32,
    eval_batch_size: int | None = None,
    num_workers: int = 4,
    seed: int = SEED,
    cache_in_ram: bool = False,
    prefetch_factor: int = 4,
) -> dict[str, DataLoader]:
    """One loader per split; only the train loader is shuffled and augmented."""
    pin_memory = torch.cuda.is_available()
    common: dict = {
        "num_workers": num_workers,
        "pin_memory": pin_memory,
        "persistent_workers": num_workers > 0,
    }
    if num_workers > 0:
        common["prefetch_factor"] = prefetch_factor

    generator = torch.Generator()
    generator.manual_seed(seed)

    loaders = {
        "train": DataLoader(
            TomatoLeafDataset(
                train_frame,
                build_train_transform(),
                cache_in_ram=cache_in_ram,
            ),
            batch_size=batch_size,
            shuffle=True,
            drop_last=True,
            generator=generator,
            **common,
        )
    }

    val_bs = eval_batch_size or batch_size
    for name, frame in (("val", val_frame), ("test", test_frame)):
        if frame is None:
            continue
        loaders[name] = DataLoader(
            TomatoLeafDataset(
                frame,
                build_eval_transform(),
                cache_in_ram=cache_in_ram,
            ),
            batch_size=val_bs,
            shuffle=False,
            **common,
        )

    return loaders
