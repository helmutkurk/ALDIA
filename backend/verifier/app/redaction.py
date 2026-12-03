"""Hide faces and licence plates before a photo leaves the server.

`redact` asks a `Detector` for boxes, grows each box by `PADDING` per side and
fills it with its mean colour, so no detail survives; all other pixels stay
identical. The real detector (`build_detector`) combines OpenCV's YuNet face
model with a YOLOv9 licence-plate model, both ONNX on the CPU through
`cv2.dnn`. The weights are not part of the repository: download them with
`training/download_redaction_models.sh` and mount them at
`REDACTION_MODEL_DIR`.

Limits: detectors miss things (very small, blurred, turned-away or covered
faces, unusual plates), and other personal details (names on signs, house
numbers, tattoos, distinctive clothing) are not looked for.
"""

import hashlib
import math
import threading
from collections.abc import Sequence
from pathlib import Path
from typing import NamedTuple, Protocol

import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageStat

from app.config import Settings
from app.embeddings.base import EmbeddingUnavailable

# Share of a box's width/height added on each side (the spec allows 10-25 %).
PADDING = 0.15

FACE_MODEL = "face_detection_yunet_2023mar.onnx"
PLATE_MODEL = "yolo-v9-t-640-license-plates-end2end.onnx"
# Pinned like in training/download_redaction_models.sh; other files are refused.
MODEL_FILES = {
    FACE_MODEL: "8f2383e4dd3cfbb4553ea8718107fc0423210dc964f9f4280604804ed2552fa4",
    PLATE_MODEL: "c3c1026ca7d0585dd88084d68182dd897113712fa734ae1557ca70174440c076",
}

# Detection runs on a copy of at most this side: never below the 512 px sent to
# the provider, so anything visible there was visible to the detector.
FACE_SIDE = 1280
# Tuned for recall: a missed face is worse than an extra hidden patch.
FACE_SCORE = 0.5
FACE_NMS = 0.3
PLATE_INPUT = 640
PLATE_SCORE = 0.2
# Large photos are also searched in overlapping tiles at this side, so plates
# that are small in the whole frame still reach the model at a useful size.
PLATE_TILE_SIDE = 1280


class Box(NamedTuple):
    """Pixels of the image given to the detector; right and bottom exclusive."""

    left: int
    top: int
    right: int
    bottom: int


class Detector(Protocol):
    name: str

    def detect(self, image: Image.Image) -> list[Box]:
        """Boxes around faces and licence plates in an RGB image."""
        ...


class RedactionUnavailable(EmbeddingUnavailable):
    """Faces and plates could not be hidden, so nothing may be sent.

    Messages stay generic: never include paths or detector errors.
    """


def redact(image: Image.Image, detector: Detector) -> Image.Image:
    """A new RGB copy of `image` with every detected box flattened."""
    rgb = image.convert("RGB")  # always a copy
    try:
        found: object = detector.detect(rgb)
    except Exception:
        raise RedactionUnavailable("Face and plate detection failed") from None
    regions = [grown(box, rgb.size) for box in checked(found)]
    for group in overlapping([region for region in regions if region is not None]):
        flatten(rgb, group)
    return rgb


def checked(found: object) -> list[Box]:
    if not isinstance(found, list | tuple):
        raise RedactionUnavailable("Face and plate detection failed")
    boxes = []
    for item in found:
        if not isinstance(item, tuple) or len(item) != 4:
            raise RedactionUnavailable("Face and plate detection failed")
        if not all(
            isinstance(value, int) and not isinstance(value, bool) for value in item
        ):
            raise RedactionUnavailable("Face and plate detection failed")
        boxes.append(Box(*item))
    return boxes


def grown(box: Box, size: tuple[int, int]) -> Box | None:
    """`box` plus `PADDING` per side, clamped; None when nothing is left."""
    width, height = box.right - box.left, box.bottom - box.top
    if width <= 0 or height <= 0:
        return None
    pad_x, pad_y = math.ceil(width * PADDING), math.ceil(height * PADDING)
    left, top = max(box.left - pad_x, 0), max(box.top - pad_y, 0)
    right = min(box.right + pad_x, size[0])
    bottom = min(box.bottom + pad_y, size[1])
    if left >= right or top >= bottom:
        return None
    return Box(left, top, right, bottom)


def touching(a: Box, b: Box) -> bool:
    return (
        a.left < b.right and b.left < a.right and a.top < b.bottom and b.top < a.bottom
    )


def overlapping(regions: Sequence[Box]) -> list[list[Box]]:
    """Group regions that overlap, so each group gets one flat colour."""
    groups: list[list[Box]] = []
    for region in regions:
        joined = [region]
        for group in groups[:]:
            if any(touching(region, other) for other in group):
                joined.extend(group)
                groups.remove(group)
        groups.append(joined)
    return groups


def flatten(image: Image.Image, group: Sequence[Box]) -> None:
    """Fill the union of `group` with its mean colour, in place."""
    left = min(box.left for box in group)
    top = min(box.top for box in group)
    right = max(box.right for box in group)
    bottom = max(box.bottom for box in group)
    crop = image.crop((left, top, right, bottom))
    mask = Image.new("L", crop.size, 0)
    draw = ImageDraw.Draw(mask)
    for box in group:
        # PIL rectangles include their end point; Box ends are exclusive.
        corners = (box.left - left, box.top - top, box.right - left, box.bottom - top)
        draw.rectangle((corners[0], corners[1], corners[2] - 1, corners[3] - 1), 255)
    mean = ImageStat.Stat(crop, mask).mean
    fill = Image.new("RGB", crop.size, tuple(round(value) for value in mean))
    image.paste(fill, (left, top), mask)


# --- the real detector -------------------------------------------------------


def bgr_copy(image: Image.Image, max_side: int) -> tuple[np.ndarray, float]:
    """A BGR array of at most `max_side` and the factor back to `image` pixels."""
    scale = min(1.0, max_side / max(image.size))
    if scale < 1.0:
        size = (
            max(1, round(image.width * scale)),
            max(1, round(image.height * scale)),
        )
        image = image.resize(size, Image.Resampling.BILINEAR, reducing_gap=2.0)
    rgb = np.asarray(image.convert("RGB"))
    return cv2.cvtColor(rgb, cv2.COLOR_RGB2BGR), 1.0 / scale


def to_box(
    left: float, top: float, right: float, bottom: float, size: tuple[int, int]
) -> Box | None:
    """Rounded outwards and clamped to `size`; None when empty."""
    if not all(math.isfinite(value) for value in (left, top, right, bottom)):
        return None
    box = Box(
        max(0, math.floor(left)),
        max(0, math.floor(top)),
        min(size[0], math.ceil(right)),
        min(size[1], math.ceil(bottom)),
    )
    if box.left >= box.right or box.top >= box.bottom:
        return None
    return box


class FacePlateDetector:
    """YuNet faces plus YOLOv9 licence plates, on the CPU."""

    name = "yunet-2023mar+yolov9-t-640-plates"

    def __init__(self, faces: cv2.FaceDetectorYN, plates: cv2.dnn.Net) -> None:
        self._faces = faces
        self._plates = plates
        # OpenCV models keep state per call; requests run in a thread pool.
        self._lock = threading.Lock()

    def detect(self, image: Image.Image) -> list[Box]:
        bgr, factor = bgr_copy(image, max(FACE_SIDE, PLATE_TILE_SIDE))
        with self._lock:
            found = self.faces(bgr) + self.plates(bgr)
        boxes = []
        for left, top, right, bottom in found:
            box = to_box(
                left * factor, top * factor, right * factor, bottom * factor, image.size
            )
            if box is not None:
                boxes.append(box)
        return boxes

    def faces(self, bgr: np.ndarray) -> list[tuple[float, float, float, float]]:
        height, width = bgr.shape[:2]
        self._faces.setInputSize((width, height))
        _, rows = self._faces.detect(bgr)
        if rows is None:
            return []
        return [
            (float(x), float(y), float(x + w), float(y + h))
            for x, y, w, h in rows[:, :4]
        ]

    def plates(self, bgr: np.ndarray) -> list[tuple[float, float, float, float]]:
        height, width = bgr.shape[:2]
        found = self.plates_in(bgr, 0, 0)
        if max(width, height) > PLATE_INPUT * 1.5:
            # 2 x 2 tiles with a quarter overlap, so a plate on a seam is whole
            # in at least one tile.
            tile_w, tile_h = math.ceil(width * 0.6), math.ceil(height * 0.6)
            for x in (0, width - tile_w):
                for y in (0, height - tile_h):
                    tile = bgr[y : y + tile_h, x : x + tile_w]
                    found += self.plates_in(tile, x, y)
        return found

    def plates_in(
        self, bgr: np.ndarray, offset_x: int, offset_y: int
    ) -> list[tuple[float, float, float, float]]:
        height, width = bgr.shape[:2]
        scale = PLATE_INPUT / max(width, height)
        new_w, new_h = round(width * scale), round(height * scale)
        pad_x, pad_y = (PLATE_INPUT - new_w) // 2, (PLATE_INPUT - new_h) // 2
        canvas = np.full((PLATE_INPUT, PLATE_INPUT, 3), 114, dtype=np.uint8)
        canvas[pad_y : pad_y + new_h, pad_x : pad_x + new_w] = cv2.resize(
            bgr, (new_w, new_h), interpolation=cv2.INTER_LINEAR
        )
        blob = cv2.dnn.blobFromImage(canvas, 1 / 255.0, swapRB=True)
        self._plates.setInput(blob)
        rows = np.asarray(self._plates.forward()).reshape(-1, 7)
        # Rows: batch, x1, y1, x2, y2, class, score in letterboxed pixels.
        return [
            (
                (float(x1) - pad_x) / scale + offset_x,
                (float(y1) - pad_y) / scale + offset_y,
                (float(x2) - pad_x) / scale + offset_x,
                (float(y2) - pad_y) / scale + offset_y,
            )
            for _, x1, y1, x2, y2, _, score in rows
            if score >= PLATE_SCORE
        ]


def build_detector(settings: Settings) -> Detector:
    """Load the pinned models from `settings.redaction_model_dir`."""
    folder = Path(settings.redaction_model_dir)
    try:
        for name, digest in MODEL_FILES.items():
            if hashlib.sha256((folder / name).read_bytes()).hexdigest() != digest:
                raise ValueError("unexpected model file")
        faces = cv2.FaceDetectorYN.create(
            str(folder / FACE_MODEL), "", (320, 320), FACE_SCORE, FACE_NMS, 5000
        )
        plates = cv2.dnn.readNetFromONNX(str(folder / PLATE_MODEL))
    except (OSError, ValueError, cv2.error):
        raise RedactionUnavailable(
            "Face and plate models are missing or unreadable; download them with "
            "training/download_redaction_models.sh and set REDACTION_MODEL_DIR"
        ) from None
    return FacePlateDetector(faces, plates)
