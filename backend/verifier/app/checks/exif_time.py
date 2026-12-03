from datetime import datetime, timedelta

from app.checks.context import CheckContext
from app.metadata import ExifState
from app.schemas import Check

# Real UTC offsets lie within -12 h .. +14 h; whole hours cover Guatemala, Mexico
# and Colombia, the target markets.
ZONE_HOURS = range(-12, 15)


def assumed_zone(local: datetime, reference: datetime) -> int:
    """Return the whole-hour UTC offset that best explains a zone-less EXIF time.

    Phones often write local time without OffsetTimeOriginal. The app's
    captured_at is UTC, so the shift to it reveals the zone; minutes and seconds
    must still agree within the usual tolerance. Implausible shifts keep UTC.
    """
    hours = round((local - reference).total_seconds() / 3600)
    return hours if hours in ZONE_HOURS else 0


def zone_label(hours: int) -> str:
    return "UTC" if hours == 0 else f"UTC{hours:+03d}:00"


def run(context: CheckContext) -> Check:
    timestamp = context.metadata.time
    if isinstance(timestamp, ExifState):
        missing = timestamp is ExifState.MISSING
        return Check(
            name="exif_time",
            passed=missing,
            detail="sin EXIF" if missing else "fecha EXIF inválida",
            code="exif_missing" if missing else "exif_time_invalid",
        )
    captured = timestamp.captured_at
    if timestamp.has_offset:
        assumption = "; zona EXIF aplicada"
    else:
        hours = assumed_zone(captured, context.report.captured_at)
        captured -= timedelta(hours=hours)
        assumption = f"; sin zona EXIF, se asume {zone_label(hours)}"
    age = (context.now - captured).total_seconds()
    difference = abs((context.report.captured_at - captured).total_seconds())
    code = "exif_time_ok"
    if not -60 <= age <= context.settings.max_age_seconds:
        code = "exif_time_outside"
    elif difference > 120:
        code = "exif_time_mismatch"
    return Check(
        name="exif_time",
        passed=code == "exif_time_ok",
        code=code,
        detail=(
            f"antigüedad EXIF {age:.0f} s; diferencia {difference:.0f} s{assumption}"
        ),
    )
