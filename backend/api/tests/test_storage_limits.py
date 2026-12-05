"""Synthetic uploads cannot exhaust storage or decode unbounded images."""

from concurrent.futures import ThreadPoolExecutor
from io import BytesIO
from pathlib import Path
from threading import Event
from uuid import uuid4

import httpx
import pytest
from fastapi.testclient import TestClient
from PIL import Image
from sqlalchemy import func, select
from test_reports import fake_verifier, fields, photo, submit

from app.models import Report
from app.services.storage import PhotoStorage, PhotoStorageFull


def test_upload_concurrency_rejects_before_reading_and_releases_slots(
    client: TestClient,
) -> None:
    started = Event()
    second_consumed = Event()
    release = Event()

    def verifier(request: httpx.Request) -> httpx.Response:
        started.set()
        assert release.wait(5)
        return fake_verifier(request)

    services = client.app.state.services
    services.verifier.client.close()
    services.verifier.client = httpx.Client(transport=httpx.MockTransport(verifier))
    request = httpx.Request(
        "POST",
        "http://testserver/api/reports",
        data=fields(),
        files={"photo": ("synthetic.jpg", photo(), "image/jpeg")},
    )
    encoded = request.read()

    def second_body():
        second_consumed.set()
        yield encoded

    with ThreadPoolExecutor(max_workers=2) as pool:
        first = pool.submit(submit, client)
        try:
            assert started.wait(5)
            second = pool.submit(
                client.post,
                "/api/reports",
                content=second_body(),
                headers={"Content-Type": request.headers["content-type"]},
            )
            assert second_consumed.wait(5)
            consumed = False

            def excess():
                nonlocal consumed
                consumed = True
                yield b"unread body"

            denied = client.post("/api/reports", content=excess())
            assert denied.status_code == 503
            assert denied.json()["error"]["code"] == "upload_busy"
            assert denied.headers["retry-after"] == "1"
            assert not consumed
            assert client.get("/api/categories").status_code == 200
        finally:
            release.set()
        assert first.result().status_code == second.result().status_code == 201
    assert submit(client).status_code == 201


def test_concurrent_uploads_share_storage_quota_and_rollback(
    client: TestClient,
) -> None:
    storage = client.app.state.services.storage
    stored_size = len(storage.prepare(photo()))
    storage.max_bytes = stored_size
    with ThreadPoolExecutor(max_workers=2) as pool:
        replies = list(pool.map(lambda _: submit(client), range(2)))
    assert sorted(reply.status_code for reply in replies) == [201, 503]
    denied = next(reply for reply in replies if reply.status_code == 503)
    assert denied.json()["error"]["code"] == "storage_full"
    assert denied.headers["retry-after"] == "60"
    assert denied.headers["cache-control"] == "no-store"
    assert sum(path.stat().st_size for path in storage.root.iterdir()) == stored_size
    with client.app.state.services.database.sessions() as session:
        assert session.scalar(select(func.count()).select_from(Report)) == 1
    # A cached derivative must obey the same quota as original photos.
    with pytest.raises(PhotoStorageFull):
        storage.thumbnail(next(storage.root.glob("*.jpg")).stem)
    assert len(list(storage.root.iterdir())) == 1


def test_free_space_reserve_keeps_existing_files_and_no_temporary(
    tmp_path: Path,
) -> None:
    storage = PhotoStorage(tmp_path / "photos", min_free_bytes=0)
    report_id = uuid4()
    storage.save(report_id, photo())
    stored = storage.path(report_id).read_bytes()
    storage.min_free_bytes = 2**63
    with pytest.raises(PhotoStorageFull):
        storage.save(uuid4(), photo())
    assert storage.path(report_id).read_bytes() == stored
    assert list(storage.root.iterdir()) == [storage.path(report_id)]


@pytest.mark.parametrize("fmt", ["JPEG", "PNG"])
def test_pixel_limit_applies_before_decode(
    client: TestClient, monkeypatch: pytest.MonkeyPatch, fmt: str
) -> None:
    # Lower the limit so a real, small fixture exercises exactly the same boundary.
    monkeypatch.setattr("app.services.storage.MAX_IMAGE_PIXELS", 640 * 480 - 1)
    with pytest.raises(ValueError, match="pixel limit"):
        client.app.state.services.storage.prepare(photo(fmt))
    monkeypatch.setattr("app.services.storage.MAX_IMAGE_PIXELS", 640 * 480)
    clean = client.app.state.services.storage.prepare(photo(fmt))
    with Image.open(BytesIO(clean)) as image:
        assert image.size == (640, 480)
