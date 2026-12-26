from app.checks.context import CheckContext
from app.config import COUNTRY_BOUNDS, Settings
from app.schemas import Check


def country_at(latitude: float, longitude: float, settings: Settings) -> str | None:
    return next(
        (
            name
            for name, (west, south, east, north) in (
                COUNTRY_BOUNDS | settings.extra_bounds
            ).items()
            if west <= longitude <= east and south <= latitude <= north
        ),
        None,
    )


def run(context: CheckContext) -> Check:
    country = country_at(
        context.report.latitude, context.report.longitude, context.settings
    )
    return Check(
        name="place",
        passed=country is not None,
        detail=f"inside {country}" if country else "fuera de las zonas admitidas",
        code="place_ok" if country else "place_outside",
    )
