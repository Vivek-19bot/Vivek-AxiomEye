from __future__ import annotations

import io
import os
import tempfile
from pathlib import Path
from typing import BinaryIO, Union

import cv2
import numpy as np
from PIL import Image


ImageInput = Union[bytes, bytearray, BinaryIO, str, Path]


def perform_ela(
    image: ImageInput,
    *,
    jpeg_quality: int = 90,
    brightness_scale: float = 10.0,
) -> tuple[int, np.ndarray]:
    original_pil = _load_pil_rgb(image)

    tmp_path = None
    try:
        with tempfile.NamedTemporaryFile(suffix=".jpg", delete=False) as tmp:
            tmp_path = tmp.name
            original_pil.save(tmp, format="JPEG", quality=int(jpeg_quality), optimize=True)

        rescaled_pil = Image.open(tmp_path).convert("RGB")

        original_bgr = cv2.cvtColor(np.asarray(original_pil), cv2.COLOR_RGB2BGR)
        rescaled_bgr = cv2.cvtColor(np.asarray(rescaled_pil), cv2.COLOR_RGB2BGR)

        diff_bgr = cv2.absdiff(original_bgr, rescaled_bgr)
        diff_gray = cv2.cvtColor(diff_bgr, cv2.COLOR_BGR2GRAY).astype(np.float32)

        max_val = float(diff_gray.max()) if diff_gray.size else 0.0
        if max_val > 0:
            diff_gray *= (255.0 / max_val) * float(brightness_scale)
        diff_gray = np.clip(diff_gray, 0.0, 255.0)

        discrepancy_map = (diff_gray / 255.0).astype(np.float32)

        mean_v = float(discrepancy_map.mean()) if discrepancy_map.size else 0.0
        p99_v = float(np.percentile(discrepancy_map, 99)) if discrepancy_map.size else 0.0
        score = int(round(np.clip((0.6 * mean_v + 0.4 * p99_v) * 100.0, 0.0, 100.0)))

        return score, discrepancy_map
    finally:
        if tmp_path and os.path.exists(tmp_path):
            try:
                os.remove(tmp_path)
            except OSError:
                pass


def _load_pil_rgb(image: ImageInput) -> Image.Image:
    if isinstance(image, (str, Path)):
        return Image.open(image).convert("RGB")

    if isinstance(image, (bytes, bytearray)):
        return Image.open(io.BytesIO(image)).convert("RGB")

    data = image.read()
    return Image.open(io.BytesIO(data)).convert("RGB")
