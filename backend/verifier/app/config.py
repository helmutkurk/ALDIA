from pathlib import Path
from typing import Literal, Self
from zoneinfo import ZoneInfo, ZoneInfoNotFoundError

from pydantic import Field, SecretStr, field_validator, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

# Broad MVP envelopes (min longitude, min latitude, max longitude, max latitude).
# These intentionally include offshore areas; they are not country polygons.
COUNTRY_BOUNDS = {
    "GT": (-92.3, 13.7, -88.2, 17.9),
    "CO": (-81.8, -4.3, -66.8, 13.6),
    "MX": (-118.5, 14.5, -86.7, 32.8),
}


def parse_place_bounds(value: str) -> dict[str, tuple[float, float, float, float]]:
    bounds: dict[str, tuple[float, float, float, float]] = {}
    for entry in (part.strip() for part in value.split(";") if part.strip()):
        name, sep, numbers = entry.partition(":")
        parts = numbers.split(",")
        if not sep or not name.strip().isalnum() or len(parts) != 4:
            raise ValueError(
                "EXTRA_PLACE_BOUNDS entries must be NAME:west,south,east,north"
            )
        west, south, east, north = (float(part) for part in parts)
        if not (-180 <= west < east <= 180 and -90 <= south < north <= 90):
            raise ValueError(
                "EXTRA_PLACE_BOUNDS entries need west<east and south<north"
            )
        key = name.strip().upper()
        # country_at merges these over COUNTRY_BOUNDS, so a reused code would
        # replace that country's envelope.
        if key in COUNTRY_BOUNDS:
            raise ValueError(
                f"EXTRA_PLACE_BOUNDS must not redefine a built-in country: {key}"
            )
        bounds[key] = (west, south, east, north)
    return bounds


class Settings(BaseSettings):
    # hide_input_in_errors: a failed startup must never print a provider key.
    model_config = SettingsConfigDict(
        env_file=None, extra="forbid", allow_inf_nan=False, hide_input_in_errors=True
    )

    # Keep the old deployment value as an alias, never as a response mode.
    verifier_mode: Literal["heuristic", "stub", "model"] = "heuristic"
    max_age_seconds: int = Field(default=600, ge=0)
    sharpness_min: float = Field(default=80.0, ge=0)
    exposure_min_mean: float = Field(default=12.0, ge=0, le=255)
    exposure_max_mean: float = Field(default=243.0, ge=0, le=255)
    exposure_max_clipped_ratio: float = Field(default=0.95, ge=0, le=1)
    screen_min_correlation: float = Field(default=0.85, gt=0, le=1)
    # IANA zone for EXIF times without OffsetTimeOriginal (phones write local time),
    # except at coordinates in a country with its own zone (see checks/exif_time.py).
    # Never guessed from the client's captured_at: that would let old photos pass.
    verifier_local_tz: str = "America/Bogota"
    # Extra envelopes for field tests outside the product countries, e.g.
    # "DE:5.8,47.2,15.1,55.1". Format: NAME:west,south,east,north;NAME:...
    extra_place_bounds: str = ""

    @property
    def extra_bounds(self) -> dict[str, tuple[float, float, float, float]]:
        return parse_place_bounds(self.extra_place_bounds)

    @field_validator("extra_place_bounds")
    @classmethod
    def valid_place_bounds(cls, value: str) -> str:
        parse_place_bounds(value)
        return value

    @model_validator(mode="after")
    def known_zone(self) -> Self:
        try:
            ZoneInfo(self.verifier_local_tz)
        except (ZoneInfoNotFoundError, ValueError):
            raise ValueError("VERIFIER_LOCAL_TZ must be an IANA time zone") from None
        return self

    # Model mode: zero-shot category check with an external embedding provider.
    # Google is the team's primary provider (2026-12-03); Amazon stays selectable.
    embedding_provider: Literal["amazon", "google"] = "google"
    embedding_model: str | None = Field(default=None, pattern=r"^[A-Za-z0-9.:_-]+$")
    embedding_region: str = Field(default="us-east-1", pattern=r"^[a-z0-9-]+$")
    embedding_dimension: int = Field(default=1024, ge=128, le=3072)
    embedding_top_k: int = Field(default=1, ge=1, le=7)
    embedding_min_similarity: float = Field(default=0.0, ge=-1, le=1)
    # Below the API's 10 s verifier timeout, so an outage still answers 503 in time.
    embedding_timeout_seconds: float = Field(default=6.0, gt=0, le=60)
    # Provider keys under their usual names; never logged or returned.
    aws_bearer_token_bedrock: SecretStr | None = None
    gemini_api_key: SecretStr | None = None
    # Face and plate models for redaction before the embedding call (model mode).
    redaction_model_dir: Path = Path("/models/redaction")

    @field_validator("embedding_model")
    @classmethod
    def model_is_one_path_segment(cls, value: str | None) -> str | None:
        # "." or ".." would be collapsed by the HTTP client and change the path.
        if value is not None and set(value) == {"."}:
            raise ValueError("EMBEDDING_MODEL must name a model")
        return value

    @model_validator(mode="after")
    def ordered_exposure(self) -> Self:
        if self.exposure_min_mean > self.exposure_max_mean:
            raise ValueError("EXPOSURE_MIN_MEAN must not exceed EXPOSURE_MAX_MEAN")
        return self

    @model_validator(mode="after")
    def model_mode_is_configured(self) -> Self:
        if self.verifier_mode != "model":
            return self
        key = (
            self.aws_bearer_token_bedrock
            if self.embedding_provider == "amazon"
            else self.gemini_api_key
        )
        if key is None or not key.get_secret_value().strip():
            name = (
                "AWS_BEARER_TOKEN_BEDROCK"
                if self.embedding_provider == "amazon"
                else "GEMINI_API_KEY"
            )
            raise ValueError(
                f"EMBEDDING_PROVIDER={self.embedding_provider} needs {name}"
            )
        return self
