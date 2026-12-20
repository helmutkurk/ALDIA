"""Allowlisted JSON application logs; never serialize requests or exceptions."""

import json
import logging
from datetime import UTC, datetime
from pathlib import Path
from traceback import walk_tb
from types import TracebackType


def safe_exception_fields(
    exception_type: type[BaseException] | None, traceback: TracebackType | None
) -> dict[str, object]:
    """Keep code locations only, without source lines, messages or frame locals."""
    return {
        "exception_type": exception_type.__name__ if exception_type else "Unknown",
        "traceback": [
            {
                "file": Path(frame.f_code.co_filename).name,
                "function": frame.f_code.co_name,
                "line": line,
            }
            for frame, line in walk_tb(traceback)
        ],
    }


class ServerExceptionFilter(logging.Filter):
    def filter(self, record: logging.LogRecord) -> bool:
        if record.exc_info:
            fields = safe_exception_fields(record.exc_info[0], record.exc_info[2])
            # Starlette re-raises handled 500s to Uvicorn. Strip the original
            # exception before any server handler (including propagation) sees it.
            record.msg = "Server exception: %s"
            record.args = (json.dumps(fields),)
            record.exc_info = None
            record.exc_text = None
            record.stack_info = None
        return True


class JsonFormatter(logging.Formatter):
    def format(self, record: logging.LogRecord) -> str:
        payload = {
            "time": datetime.now(UTC).isoformat(),
            "level": record.levelname,
            "event": record.getMessage(),
        }
        fields = getattr(record, "request_fields", {})
        for name in (
            "method",
            "route",
            "status",
            "duration_ms",
            "request_id",
            "exception_type",
            "traceback",
        ):
            if name in fields:
                payload[name] = fields[name]
        return json.dumps(payload, ensure_ascii=False)


def configure_logging() -> None:
    server_logger = logging.getLogger("uvicorn.error")
    if not any(isinstance(f, ServerExceptionFilter) for f in server_logger.filters):
        server_logger.addFilter(ServerExceptionFilter())
    logger = logging.getLogger("app")
    if not any(
        isinstance(handler.formatter, JsonFormatter) for handler in logger.handlers
    ):
        handler = logging.StreamHandler()
        handler.setFormatter(JsonFormatter())
        logger.addHandler(handler)
    logger.setLevel(logging.INFO)
