"""The real face and licence-plate detector (OpenCV, imported lazily).

Kept apart from `app.redaction` so heuristic mode never imports `cv2`:
`app.redaction.build_detector` imports this module only in model mode.
"""

import hashlib
import math
import threading
from pathlib import Path

import cv2
import numpy as np
from PIL import Image

from app.config import Settings
from app.redaction import Box, Detector, RedactionUnavailable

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


def load_detector(settings: Settings) -> Detector:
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
