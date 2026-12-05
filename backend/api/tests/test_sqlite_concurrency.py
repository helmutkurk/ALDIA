"""File-backed SQLite must allow public reads alongside short staff writes."""

from pathlib import Path

import httpx
from fastapi.testclient import TestClient
from sqlalchemy import text
from test_reports import fake_verifier, submit

from app.db import Database
from app.models import AuthEvent


def test_sqlite_wal_and_timeout_on_each_connection(tmp_path: Path) -> None:
    database = Database(f"sqlite:///{tmp_path / 'wal.db'}")
    try:
        with database.engine.begin() as writer:
            writer.execute(text("CREATE TABLE sample (value INTEGER)"))
            writer.execute(text("INSERT INTO sample VALUES (1)"))
        with database.engine.connect() as reader, database.engine.connect() as writer:
            for connection in (reader, writer):
                assert connection.scalar(text("PRAGMA journal_mode")) == "wal"
                assert connection.scalar(text("PRAGMA busy_timeout")) == 10000
            reader.exec_driver_sql("BEGIN")
            assert reader.scalar(text("SELECT value FROM sample")) == 1
            writer.execute(text("UPDATE sample SET value=2"))
            writer.commit()  # Must finish while the reader's snapshot stays open.
            assert reader.scalar(text("SELECT value FROM sample")) == 1
            reader.rollback()
            assert reader.scalar(text("SELECT value FROM sample")) == 2
    finally:
        database.engine.dispose()


def test_verifier_call_does_not_hold_sqlite_writer_lock(client: TestClient) -> None:
    services = client.app.state.services

    def verifier(request: httpx.Request) -> httpx.Response:
        # A separate staff login transaction can commit while verification runs.
        with services.database.sessions() as session:
            session.add(
                AuthEvent(
                    actor="anonymous", actor_role="anonymous", action="login_failed"
                )
            )
            session.commit()
        return fake_verifier(request)

    services.verifier.client.close()
    services.verifier.client = httpx.Client(transport=httpx.MockTransport(verifier))
    assert submit(client).status_code == 201
