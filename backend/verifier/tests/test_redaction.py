"""Faces and licence plates are hidden before a photo goes to the provider.

These tests are the specification for `app/redaction.py`. Do not edit them;
an implementation is done when they pass unchanged.

- `Box(left, top, right, bottom)`: NamedTuple of ints in pixels of the image the
  detector was given; right and bottom are exclusive.
- `Detector` protocol: `name: str` and `detect(image) -> list[Box]` for an RGB
  PIL image.
- `redact(image, detector)` returns a new RGB image of the same size. Every box,
  grown by 10 to 25 % of its width/height on each side and clamped to the image,
  is flattened so no detail survives; every pixel outside the grown boxes is
  unchanged. A failing or malformed detector raises `RedactionUnavailable`
  (a subclass of `EmbeddingUnavailable`, so the service answers 503) with a
  generic message.
- `build_detector(settings)` loads the real face and plate models from
  `settings.redaction_model_dir` (`REDACTION_MODEL_DIR`, default
  `/models/redaction`) and raises `RedactionUnavailable` naming
  `REDACTION_MODEL_DIR` when they are missing.
- `EmbeddingClassifier(embedder, detector=...)`: the detector is required and
  runs on every photo before `embed_image`, never during warm-up.
- `create_app(settings, *, embedding_transport=None, detector=None)`: model mode
  uses the given detector or `build_detector(config)` (looked up in `app.main`);
  heuristic mode never builds one.

Real-model tests run only when `REDACTION_MODEL_DIR` points to the downloaded
models; sample tests additionally need `REDACTION_SAMPLES` with `faces/`,
`plates/` and `none/` folders of JPEGs (kept outside the repo).
"""

import base64
import json
import os
import random
import subprocess
import sys
import time
from io import BytesIO
from pathlib import Path

import httpx
import pytest
from fastapi.testclient import TestClient
from PIL import Image, ImageChops, ImageDraw, ImageStat
from test_embedding_classifier import CountingEmbedder
from test_embeddings import KEY, axis, text_vector
from test_verifier import fields

import app.main
from app.checks.embedding_classifier import MAX_SIDE, EmbeddingClassifier
from app.config import Settings
from app.embeddings.base import EmbeddingUnavailable, Vector
from app.main import create_app
from app.redaction import Box, RedactionUnavailable, build_detector, redact

SIZE = (400, 300)
BOX = Box(100, 80, 200, 160)  # 100 x 80
FLAT = 12.0  # largest per-channel standard deviation that counts as "no detail"


# --- helpers -----------------------------------------------------------------


def checker(size: tuple[int, int] = SIZE, cell: int = 4) -> Image.Image:
    image = Image.new("RGB", size, "white")
    draw = ImageDraw.Draw(image)
    for y in range(0, size[1], cell):
        for x in range((y // cell) % 2 * cell, size[0], 2 * cell):
            draw.rectangle((x, y, x + cell - 1, y + cell - 1), fill="black")
    return image


def noise(size: tuple[int, int] = SIZE, seed: int = 7) -> Image.Image:
    data = random.Random(seed).randbytes(size[0] * size[1] * 3)
    return Image.frombytes("RGB", size, data)


def stripes(size: tuple[int, int], width: int = 40) -> Image.Image:
    image = Image.new("RGB", size, "white")
    draw = ImageDraw.Draw(image)
    for x in range(0, size[0], 2 * width):
        draw.rectangle((x, 0, x + width - 1, size[1]), fill="navy")
    return image


def spread(image: Image.Image, area: tuple[int, int, int, int]) -> float:
    """Largest per-channel standard deviation inside `area`."""
    return max(ImageStat.Stat(image.convert("RGB").crop(area)).stddev)


def same(
    left: Image.Image, right: Image.Image, area: tuple[int, int, int, int]
) -> bool:
    return ImageChops.difference(left.crop(area), right.crop(area)).getbbox() is None


class Fixed:
    name = "fixed"

    def __init__(self, *boxes: Box) -> None:
        self.boxes = list(boxes)
        self.calls = 0

    def detect(self, image: Image.Image) -> list[Box]:
        self.calls += 1
        return list(self.boxes)


class Fraction:
    """Reports the middle of whatever image it gets, at any resolution."""

    name = "fraction"

    def __init__(self) -> None:
        self.sizes: list[tuple[int, int]] = []

    def detect(self, image: Image.Image) -> list[Box]:
        self.sizes.append(image.size)
        width, height = image.size
        return [Box(width // 4, height // 4, 3 * width // 4, 3 * height // 4)]


class Broken:
    name = "broken"

    def __init__(self, result: object = None, error: Exception | None = None) -> None:
        self.result = result
        self.error = error

    def detect(self, image: Image.Image) -> object:
        if self.error is not None:
            raise self.error
        return self.result


class CapturingEmbedder(CountingEmbedder):
    def __init__(self) -> None:
        super().__init__()
        self.sent: list[bytes] = []

    def embed_image(self, jpeg: bytes) -> Vector:
        self.sent.append(jpeg)
        return super().embed_image(jpeg)


def decoded(jpeg: bytes) -> Image.Image:
    image = Image.open(BytesIO(jpeg))
    image.load()
    return image


def middle(image: Image.Image, margin: float = 0.3) -> tuple[int, int, int, int]:
    width, height = image.size
    return (
        int(width * margin),
        int(height * margin),
        int(width * (1 - margin)),
        int(height * (1 - margin)),
    )


def photo_bytes(image: Image.Image) -> bytes:
    buffer = BytesIO()
    image.save(buffer, format="JPEG", quality=95)
    return buffer.getvalue()


# --- redact() ----------------------------------------------------------------


def test_box_is_a_named_tuple_of_ints() -> None:
    box = Box(1, 2, 3, 4)
    assert (box.left, box.top, box.right, box.bottom) == (1, 2, 3, 4)
    assert tuple(box) == (1, 2, 3, 4)


@pytest.mark.parametrize("pattern", [checker, noise], ids=["checker", "noise"])
def test_boxes_are_flattened_with_padding_and_nothing_else_changes(pattern) -> None:
    source = pattern()
    assert spread(source, tuple(BOX)) > 60  # the box really has detail
    out = redact(source, Fixed(BOX))
    assert out.mode == "RGB" and out.size == source.size
    # At least 10 % padding: 10 px left/right, 8 px top/bottom are hidden too.
    assert spread(out, (90, 72, 210, 168)) < FLAT
    # At most 25 % padding: nothing outside (75, 60, 225, 180) changes.
    for strip in [
        (0, 0, 400, 60),
        (0, 180, 400, 300),
        (0, 60, 75, 180),
        (225, 60, 400, 180),
    ]:
        assert same(out, source, strip), strip


def test_redact_returns_a_new_image_and_keeps_the_input() -> None:
    source = noise()
    before = source.tobytes()
    out = redact(source, Fixed(BOX))
    assert out is not source
    assert source.tobytes() == before


def test_several_and_overlapping_boxes_are_all_hidden() -> None:
    source = checker()
    boxes = [Box(20, 20, 80, 70), Box(60, 50, 140, 120), Box(300, 200, 380, 280)]
    out = redact(source, Fixed(*boxes))
    for box in boxes:
        assert spread(out, tuple(box)) < FLAT, box


def test_boxes_are_clamped_to_the_image() -> None:
    source = checker()
    out = redact(source, Fixed(Box(-50, -40, 60, 50), Box(350, 250, 500, 400)))
    assert out.size == SIZE
    assert spread(out, (0, 0, 60, 50)) < FLAT
    assert spread(out, (350, 250, 400, 300)) < FLAT


def test_tiny_boxes_still_hide_their_content() -> None:
    source = noise()
    out = redact(source, Fixed(Box(200, 150, 206, 156)))
    assert spread(out, (200, 150, 206, 156)) < FLAT


def test_empty_inverted_and_outside_boxes_change_nothing() -> None:
    source = noise()
    boxes = [Box(10, 10, 10, 50), Box(50, 50, 20, 20), Box(500, 500, 600, 600)]
    out = redact(source, Fixed(*boxes))
    assert out.tobytes() == source.tobytes()


@pytest.mark.parametrize("mode", ["L", "RGBA", "P", "RGB"])
def test_without_boxes_the_photo_is_an_unchanged_rgb_copy(mode: str) -> None:
    source = noise().convert(mode)
    out = redact(source, Fixed())
    assert out.mode == "RGB" and out is not source
    assert out.tobytes() == source.convert("RGB").tobytes()


def test_the_detector_sees_an_rgb_image() -> None:
    seen: list[str] = []

    class Recording:
        name = "recording"

        def detect(self, image: Image.Image) -> list[Box]:
            seen.append(image.mode)
            return []

    redact(noise().convert("RGBA"), Recording())
    assert seen == ["RGB"]


def test_detector_errors_are_unavailable_and_generic() -> None:
    detector = Broken(error=RuntimeError("secret /models/redaction/face.onnx"))
    with pytest.raises(RedactionUnavailable) as caught:
        redact(noise(), detector)
    assert issubclass(RedactionUnavailable, EmbeddingUnavailable)
    assert "secret" not in str(caught.value)
    assert "face.onnx" not in str(caught.value)


@pytest.mark.parametrize("result", [None, "box", [(1, 2, 3)], [("a", "b", "c", "d")]])
def test_malformed_detector_results_are_unavailable(result: object) -> None:
    with pytest.raises(RedactionUnavailable):
        redact(noise(), Broken(result=result))


# --- EmbeddingClassifier -----------------------------------------------------


def test_classifier_requires_a_detector() -> None:
    with pytest.raises(TypeError):
        EmbeddingClassifier(CountingEmbedder())  # type: ignore[call-arg]


def test_the_provider_only_receives_the_redacted_photo() -> None:
    embedder = CapturingEmbedder()
    detector = Fraction()
    model = EmbeddingClassifier(embedder, detector=detector)
    source = stripes((1600, 1200))
    assert spread(source, middle(source)) > 60
    model.classify(source, "pothole")
    [jpeg] = embedder.sent
    sent = decoded(jpeg)
    assert max(sent.size) <= MAX_SIDE and not sent.getexif()
    assert spread(sent, middle(sent)) < FLAT + 3  # small allowance for JPEG noise
    width, height = sent.size
    assert spread(sent, (0, 0, width, height // 10)) > 60  # the rest is kept
    # Detection runs at least at the resolution that is sent, not on a thumbnail.
    assert detector.sizes and min(max(size) for size in detector.sizes) >= MAX_SIDE


def test_detector_runs_once_per_photo_and_not_during_warm_up() -> None:
    detector = Fixed()
    model = EmbeddingClassifier(CountingEmbedder(), detector=detector)
    model.warm_up()
    assert detector.calls == 0
    model.classify(noise(), "pothole")
    model.classify(noise(), "pothole")
    assert detector.calls == 2


def test_no_upload_when_the_detector_fails() -> None:
    embedder = CountingEmbedder()
    model = EmbeddingClassifier(embedder, detector=Broken(error=OSError("boom")))
    model.warm_up()
    with pytest.raises(EmbeddingUnavailable):
        model.classify(noise(), "pothole")
    assert embedder.image_calls == 0


# --- the service -------------------------------------------------------------


def google_settings(**overrides: object) -> Settings:
    return Settings.model_validate(
        {
            "verifier_mode": "model",
            "embedding_provider": "google",
            "gemini_api_key": KEY,
            **overrides,
        }
    )


def google_mock(seen: list[httpx.Request]) -> httpx.MockTransport:
    def handler(request: httpx.Request) -> httpx.Response:
        seen.append(request)
        part = json.loads(request.content)["content"]["parts"][0]
        vector = (
            axis({"pothole": 1.0})
            if "inline_data" in part
            else text_vector(part["text"])
        )
        return httpx.Response(200, json={"embedding": {"values": vector}})

    return httpx.MockTransport(handler)


def image_requests(seen: list[httpx.Request]) -> list[Image.Image]:
    images = []
    for request in seen:
        part = json.loads(request.content)["content"]["parts"][0]
        if "inline_data" in part:
            images.append(decoded(base64.b64decode(part["inline_data"]["data"])))
    return images


def post_photo(client: TestClient, image: Image.Image) -> httpx.Response:
    return client.post(
        "/verify",
        data=fields(),
        files={"photo": ("photo.jpg", photo_bytes(image), "image/jpeg")},
    )


def test_the_service_sends_the_redacted_photo() -> None:
    seen: list[httpx.Request] = []
    app_ = create_app(
        google_settings(), embedding_transport=google_mock(seen), detector=Fraction()
    )
    with TestClient(app_) as client:
        response = post_photo(client, stripes((1600, 1200)))
    assert response.status_code == 200, response.text
    [sent] = image_requests(seen)
    assert spread(sent, middle(sent)) < FLAT + 3


def test_the_service_answers_503_and_uploads_nothing_when_detection_fails() -> None:
    seen: list[httpx.Request] = []
    app_ = create_app(
        google_settings(),
        embedding_transport=google_mock(seen),
        detector=Broken(error=RuntimeError("secret")),
    )
    with TestClient(app_, raise_server_exceptions=False) as client:
        response = post_photo(client, stripes((800, 600)))
    assert response.status_code == 503
    assert response.json()["error"]["code"] == "classifier_unavailable"
    assert "secret" not in response.text
    assert image_requests(seen) == []


def test_model_mode_without_model_files_fails_at_startup(
    monkeypatch: pytest.MonkeyPatch, tmp_path: Path
) -> None:
    monkeypatch.setattr(app.main, "build_detector", build_detector)
    seen: list[httpx.Request] = []
    with pytest.raises(RedactionUnavailable, match="REDACTION_MODEL_DIR"):
        app_ = create_app(
            google_settings(redaction_model_dir=tmp_path),
            embedding_transport=google_mock(seen),
        )
        with TestClient(app_):
            pass
    assert image_requests(seen) == []


def test_heuristic_mode_never_builds_a_detector(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    def refuse(_settings: Settings) -> object:
        raise AssertionError("heuristic mode must not load the detector")

    monkeypatch.setattr(app.main, "build_detector", refuse)
    with TestClient(create_app(Settings())) as client:
        response = post_photo(client, stripes((640, 480)))
    assert response.status_code == 200, response.text


def test_heuristic_mode_does_not_import_opencv() -> None:
    # A fresh interpreter, because this test run may already have loaded cv2.
    code = (
        "import sys\n"
        "from app.main import create_app\n"
        "from app.config import Settings\n"
        "create_app(Settings())\n"
        "assert 'cv2' not in sys.modules, 'cv2 imported in heuristic mode'\n"
    )
    env = {key: value for key, value in os.environ.items() if key != "VERIFIER_MODE"}
    result = subprocess.run(
        [sys.executable, "-c", code],
        cwd=Path(__file__).parents[1],
        env=env,
        capture_output=True,
        text=True,
        check=False,
    )
    assert result.returncode == 0, result.stderr


def test_redaction_model_dir_setting(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.delenv("REDACTION_MODEL_DIR", raising=False)
    assert Settings().redaction_model_dir == Path("/models/redaction")
    monkeypatch.setenv("REDACTION_MODEL_DIR", "/srv/aldia/redaction")
    assert Settings().redaction_model_dir == Path("/srv/aldia/redaction")


def test_no_model_weights_are_committed() -> None:
    root = Path(__file__).parents[1]
    suffixes = {".onnx", ".pt", ".pth", ".tflite", ".caffemodel", ".pb", ".weights"}
    found = [
        path
        for path in root.rglob("*")
        if path.suffix in suffixes and ".venv" not in path.parts
    ]
    assert found == []


# --- the real models (opt-in) ------------------------------------------------

MODEL_DIR = os.environ.get("REDACTION_MODEL_DIR", "")
SAMPLES = os.environ.get("REDACTION_SAMPLES", "")
needs_models = pytest.mark.skipif(
    not MODEL_DIR or not Path(MODEL_DIR).is_dir(),
    reason="set REDACTION_MODEL_DIR to the downloaded models",
)


@pytest.fixture(scope="module")
def real_detector():
    return build_detector(Settings(redaction_model_dir=Path(MODEL_DIR)))


@needs_models
def test_real_detector_finds_nothing_in_plain_images(real_detector) -> None:
    assert isinstance(real_detector.name, str) and real_detector.name
    assert real_detector.detect(Image.new("RGB", (1600, 1200), "gray")) == []
    assert real_detector.detect(stripes((1600, 1200))) == []


@needs_models
def test_real_detector_boxes_are_inside_the_image(real_detector) -> None:
    for box in real_detector.detect(noise((1600, 1200))):
        assert isinstance(box, Box)
        assert 0 <= box.left < box.right <= 1600 and 0 <= box.top < box.bottom <= 1200


@needs_models
def test_real_detector_is_fast_enough(real_detector) -> None:
    # The API waits 10 s for the whole verification, the provider gets 6 s.
    image = noise((4000, 3000))
    real_detector.detect(image)
    start = time.perf_counter()
    redact(image, real_detector)
    assert time.perf_counter() - start < 1.5


def samples(kind: str) -> list[Path]:
    folder = Path(SAMPLES) / kind
    files = sorted(folder.glob("*.jpg")) + sorted(folder.glob("*.jpeg"))
    if not files:
        pytest.skip(f"no samples in REDACTION_SAMPLES/{kind}")
    return files


@needs_models
@pytest.mark.parametrize("kind", ["faces", "plates"])
def test_real_detector_finds_every_sample(real_detector, kind: str) -> None:
    missed = [
        path.name
        for path in samples(kind)
        if not real_detector.detect(Image.open(path).convert("RGB"))
    ]
    assert missed == []


@needs_models
def test_real_detector_leaves_street_problems_mostly_visible(real_detector) -> None:
    for path in samples("none"):
        image = Image.open(path).convert("RGB")
        hidden = ImageChops.difference(image, redact(image, real_detector))
        changed = sum(1 for value in hidden.convert("L").getdata() if value)
        assert changed / (image.width * image.height) < 0.2, path.name
