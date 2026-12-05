import os
import shutil
import tempfile
import warnings
from io import BytesIO
from pathlib import Path
from threading import Lock
from uuid import UUID

from PIL import Image, ImageOps, UnidentifiedImageError

THUMBNAIL_EDGE = 320
MAX_IMAGE_PIXELS = 20_000_000


class PhotoStorageFull(Exception):
    pass


class PhotoStorage:
    def __init__(
        self,
        root: Path,
        *,
        max_bytes: int = 1024**3,
        min_free_bytes: int = 256 * 1024**2,
    ) -> None:
        self.root = root.resolve()
        self.max_bytes = max_bytes
        self.min_free_bytes = min_free_bytes
        self.write_lock = Lock()

    def path(self, report_id: UUID | str) -> Path:
        try:
            validated = UUID(str(report_id))
        except ValueError as exc:
            raise ValueError("Photo ID must be a UUID") from exc
        return self.root / f"{validated}.jpg"

    def thumbnail_path(self, report_id: UUID | str) -> Path:
        return self.path(report_id).with_suffix(".thumb.jpg")

    def thumbnail(self, report_id: UUID | str) -> Path | None:
        """Return the cached JPEG thumbnail, generating it atomically on first use."""
        source = self.path(report_id)
        target = self.thumbnail_path(report_id)
        if target.is_file():
            return target
        if not source.is_file():
            return None
        try:
            with warnings.catch_warnings():
                warnings.simplefilter("error", Image.DecompressionBombWarning)
                with Image.open(source) as image:
                    image.load()
                    small = image.convert("RGB")
        except (UnidentifiedImageError, OSError, Image.DecompressionBombWarning):
            return None
        small.thumbnail((THUMBNAIL_EDGE, THUMBNAIL_EDGE), Image.Resampling.LANCZOS)
        clean = Image.new("RGB", small.size)
        clean.paste(small)
        output = BytesIO()
        clean.save(output, format="JPEG", quality=72, optimize=True)
        self._write_atomic(target, output.getvalue())
        return target

    def ensure_private(self) -> None:
        self.root.mkdir(parents=True, exist_ok=True, mode=0o700)
        self.root.chmod(0o700)

    def probe(self) -> None:
        """Exercise an actual write, without leaving a health-check artifact."""
        self.ensure_private()
        with tempfile.TemporaryFile(dir=self.root) as file:
            file.write(b"health")
            file.flush()

    def prepare(self, data: bytes) -> bytes:
        """Sniff, fully decode, orient, and re-encode without any source metadata."""
        try:
            with warnings.catch_warnings():
                warnings.simplefilter("error", Image.DecompressionBombWarning)
                with Image.open(BytesIO(data)) as source:
                    if source.format not in {"JPEG", "PNG"}:
                        raise ValueError("Only JPEG and PNG images are supported")
                    if source.width * source.height > MAX_IMAGE_PIXELS:
                        raise ValueError("Image exceeds the pixel limit")
                    source.load()
                    oriented = ImageOps.exif_transpose(source).convert("RGB")
                    clean = Image.new("RGB", oriented.size)
                    clean.paste(oriented)
                    output = BytesIO()
                    clean.save(output, format="JPEG", quality=90)
                    return output.getvalue()
        except (
            UnidentifiedImageError,
            OSError,
            Image.DecompressionBombError,
            Image.DecompressionBombWarning,
        ) as exc:
            raise ValueError("Image could not be decoded safely") from exc

    def save(self, report_id: UUID, data: bytes) -> None:
        target = self.path(report_id)
        self.ensure_private()
        self._write_atomic(target, data)

    def _write_atomic(self, target: Path, data: bytes) -> None:
        # Photo and thumbnail writers share one budget in the single API process.
        with self.write_lock:
            used = sum(
                path.stat().st_size for path in self.root.iterdir() if path.is_file()
            )
            if (
                used + len(data) > self.max_bytes
                or shutil.disk_usage(self.root).free - len(data) < self.min_free_bytes
            ):
                raise PhotoStorageFull
            self._replace(target, data)

    def _replace(self, target: Path, data: bytes) -> None:
        temporary: str | None = None
        try:
            with tempfile.NamedTemporaryFile(dir=self.root, delete=False) as file:
                temporary = file.name
                file.write(data)
                file.flush()
                os.fsync(file.fileno())
            os.replace(temporary, target)
        finally:
            if temporary is not None:
                Path(temporary).unlink(missing_ok=True)

    def delete(self, report_id: UUID) -> None:
        self.path(report_id).unlink(missing_ok=True)
        self.thumbnail_path(report_id).unlink(missing_ok=True)
