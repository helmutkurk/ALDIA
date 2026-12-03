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

import math
from collections.abc import Sequence
from typing import NamedTuple, Protocol

from PIL import Image, ImageDraw, ImageStat

from app.config import Settings
from app.embeddings.base import EmbeddingUnavailable

# Share of a box's width/height added on each side (the spec allows 10-25 %).
PADDING = 0.15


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


def build_detector(settings: Settings) -> Detector:
    """Load the real face and plate detector (model mode only).

    The import is deferred so heuristic mode never loads OpenCV.
    """
    from app.redaction_models import load_detector

    return load_detector(settings)
