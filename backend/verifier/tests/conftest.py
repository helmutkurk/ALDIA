"""Shared fixtures.

Model-mode tests never load the real face/plate detector: `create_app` gets a
detector that finds nothing, unless a test restores `app.main.build_detector`
(see test_redaction.py). Never edit this file to make an implementation pass.
"""

from collections.abc import Iterator

import pytest
from PIL import Image

import app.main


class NoBoxes:
    """A detector that finds nothing."""

    name = "none"

    def detect(self, image: Image.Image) -> list[object]:
        return []


NO_BOXES = NoBoxes()


@pytest.fixture(autouse=True)
def no_real_detector(monkeypatch: pytest.MonkeyPatch) -> Iterator[None]:
    monkeypatch.setattr(app.main, "build_detector", lambda _settings: NO_BOXES)
    yield
