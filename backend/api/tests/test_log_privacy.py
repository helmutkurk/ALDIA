import asyncio
import io
import json
import logging
from pathlib import Path
from unittest.mock import Mock
from uuid import UUID

import pytest
from fastapi import Request
from fastapi.responses import JSONResponse
from starlette.background import BackgroundTask
from uvicorn import Config
from uvicorn.protocols.http.h11_impl import H11Protocol
from uvicorn.server import ServerState

from app.config import Settings
from app.logging_config import JsonFormatter, ServerExceptionFilter, configure_logging
from app.main import create_app


@pytest.mark.parametrize("failure", ["plain", "chained", "group", "background"])
def test_uvicorn_exception_logs_exclude_private_data(
    tmp_path: Path, caplog: pytest.LogCaptureFixture, failure: str
) -> None:
    app = create_app(Settings(database_url="sqlite://", photo_dir=tmp_path))

    async def fail() -> None:
        private_local = "SYNTHETIC_PRIVATE_LOCAL"
        if failure == "chained":
            try:
                raise ValueError("SYNTHETIC_PRIVATE_CAUSE")
            except ValueError as cause:
                raise RuntimeError("SYNTHETIC_PRIVATE_MESSAGE") from cause
        if failure == "group":
            raise ExceptionGroup("SYNTHETIC_PRIVATE_GROUP", [ValueError(private_local)])
        error = RuntimeError("SYNTHETIC_PRIVATE_MESSAGE")
        error.add_note("SYNTHETIC_PRIVATE_NOTE")
        raise error

    @app.get("/_test/failure/{value}")
    async def broken(request: Request) -> JSONResponse:
        if failure == "background":
            return JSONResponse({"ok": True}, background=BackgroundTask(fail))
        await fail()
        return JSONResponse({"ok": True})

    async def run() -> bytes:
        config = Config(
            app,
            access_log=False,
            proxy_headers=False,
            lifespan="off",
            log_config=None,
        )
        config.load()
        transport = Mock(spec=asyncio.Transport)
        transport.get_extra_info.side_effect = lambda key, default=None: {
            "sockname": ("127.0.0.1", 8000),
            "peername": ("127.0.0.1", 1234),
        }.get(key, default)
        transport.is_closing.return_value = False
        state = ServerState()
        protocol = H11Protocol(config, state, {})
        protocol.connection_made(transport)
        protocol.data_received(
            b"GET /_test/failure/SYNTHETIC_PRIVATE_PATH"
            b"?email=SYNTHETIC_PRIVATE_QUERY HTTP/1.1\r\nHost: localhost\r\n"
            b"X-Request-ID: SYNTHETIC_PRIVATE_HEADER\r\nConnection: close\r\n\r\n"
        )
        await asyncio.wait_for(asyncio.gather(*list(state.tasks)), timeout=5)
        return b"".join(call.args[0] for call in transport.write.call_args_list)

    try:
        with caplog.at_level(logging.INFO):
            response = asyncio.run(run())
    finally:
        app.state.services.verifier.close()
        app.state.services.database.engine.dispose()

    assert b"200 OK" in response if failure == "background" else b"500" in response
    assert b"SYNTHETIC_PRIVATE" not in response
    # Check both normal logging and the application's JSON formatter, including
    # propagated records. Neither may retain a raw exception for another handler.
    assert "SYNTHETIC_PRIVATE" not in caplog.text
    records = [r for r in caplog.records if r.levelno >= logging.ERROR]
    assert records
    for record in records:
        assert record.exc_info is None
        assert not record.exc_text
        assert "SYNTHETIC_PRIVATE" not in JsonFormatter().format(record)

    error = next(r for r in records if r.name == "app.main")
    payload = json.loads(JsonFormatter().format(error))
    assert payload["exception_type"] == (
        "ExceptionGroup" if failure == "group" else "RuntimeError"
    )
    assert payload["route"] == "/_test/failure/{value}"
    assert UUID(payload["request_id"]).version == 4
    if failure != "background":
        assert f"x-request-id: {payload['request_id']}".encode() in response
    assert any(
        frame["file"] == "test_log_privacy.py" and frame["function"] == "fail"
        for frame in payload["traceback"]
    )
    assert all(
        set(frame) == {"file", "function", "line"} and frame["line"] > 0
        for frame in payload["traceback"]
    )


def test_server_filter_preserves_logging_configuration(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    output = io.StringIO()
    handler = logging.StreamHandler(output)
    handler.setFormatter(logging.Formatter("%(levelname)s %(message)s"))
    server = logging.getLogger("uvicorn.error")
    monkeypatch.setattr(server, "handlers", [handler])
    monkeypatch.setattr(server, "filters", [])
    monkeypatch.setattr(server, "level", logging.ERROR)
    monkeypatch.setattr(server, "propagate", False)
    configure_logging()
    configure_logging()
    assert server.handlers == [handler]
    assert server.level == logging.ERROR
    assert not server.propagate
    assert sum(isinstance(f, ServerExceptionFilter) for f in server.filters) == 1

    error = RuntimeError("SYNTHETIC_PRIVATE_MESSAGE")
    record = server.makeRecord(
        server.name,
        logging.ERROR,
        __file__,
        1,
        "SYNTHETIC_PRIVATE_FORMAT %s",
        ("SYNTHETIC_PRIVATE_ARGUMENT",),
        (RuntimeError, error, None),
        sinfo="SYNTHETIC_PRIVATE_STACK",
    )
    # A previously formatted record may already hold a cached exception string.
    handler.format(record)
    server.handle(record)
    assert "SYNTHETIC_PRIVATE" not in output.getvalue()
    assert "RuntimeError" in output.getvalue()
    assert record.exc_info is None and record.exc_text is None
    assert record.stack_info is None
