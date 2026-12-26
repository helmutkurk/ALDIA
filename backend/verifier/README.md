# Aldia verifier

Internal Python 3.12 / FastAPI image verifier, port 8001. Keep this service off
the public internet. The binding interface is
[`documentation/api-contract.md`](../../documentation/api-contract.md).

## Install and run

From `backend/verifier`:

```sh
uv sync --frozen
uv run uvicorn app.main:create_app --factory --host 127.0.0.1 --port 8001 --no-access-log
```

`make install` and `make dev` are available; development enables reload.
`GET /health` returns `{"status":"ok","mode":"heuristic"}`.
JPEG/PNG images above 20 million pixels are rejected before decoding, independently
of the compressed upload limit. Declared MIME types and filenames are untrusted;
the decoder validates the actual image format.
`POST /verify` accepts multipart fields `photo`, `category`, `latitude`,
`longitude`, `captured_at`. All other or repeated fields are rejected. Coordinates
must be finite and in range, and the capture time must include a timezone.
Errors use `{"error":{"code":"...","message":"..."}}` with generic messages.
Undecodable or unsupported image content returns 422, since no meaningful hash
can be computed. Decodable images return the contract's checks, including failed
checks. There is a fixed 32 MiB photo safety limit, plus 64 KiB of multipart
headers/fields, enforced before parsing and regardless of Content-Length. This
allows the API to send an image re-encoded from an upload of up to 8 MiB.

| Variable | Default | Meaning |
| --- | --- | --- |
| `VERIFIER_MODE` | `heuristic` | `heuristic`, legacy alias `stub`, or `model` (embedding category check, see below). |
| `MAX_AGE_SECONDS` | `600` | Largest submitted/EXIF age, inclusive; timestamps up to 60 seconds ahead are accepted. |
| `SHARPNESS_MIN` | `80` | Minimum signed Laplacian variance on the 320-pixel grayscale thumbnail. |
| `EXPOSURE_MIN_MEAN` | `12` | Minimum mean grayscale luminance. |
| `EXPOSURE_MAX_MEAN` | `243` | Maximum mean grayscale luminance. |
| `EXPOSURE_MAX_CLIPPED_RATIO` | `0.95` | Maximum fraction of pixels <= 5 or >= 250. |
| `SCREEN_MIN_CORRELATION` | `0.85` | Minimum local periodic correlation peak for a soft screen-photo hint. |
| `VERIFIER_LOCAL_TZ` | `America/Bogota` | IANA zone for EXIF times without OffsetTimeOriginal at coordinates outside CO (always `America/Bogota`) and GT (always `America/Guatemala`). |
| `EXTRA_PLACE_BOUNDS` | empty | Extra envelopes for field tests outside GT/CO/MX, `NAME:west,south,east,north` separated by `;` (e.g. `DE:5.8,47.2,15.1,55.1`). Never set in production. Startup fails if a `NAME` is `GT`, `CO` or `MX`, in any case. |
| `REDACTION_MODEL_DIR` | `/models/redaction` | Folder with the face and licence-plate models; required in model mode only (see "Model mode"). |

Settings come from the process environment. No environment files are loaded.
`.env.example` lists names only; do not load its empty values as configuration.

## Checks and limitations

- `image`: decode JPEG/PNG by content, reject unsafe decompression/truncation,
  apply EXIF orientation, and require width >= 640 and height >= 480.
- `place`: a coordinate must fall inside one of the inclusive bounding boxes in
  `app/config.py`. Values are `(west, south, east, north)`: GT
  `(-92.3, 13.7, -88.2, 17.9)`, CO `(-81.8, -4.3, -66.8, 13.6)`, MX
  `(-118.5, 14.5, -86.7, 32.8)`. These are broad MVP envelopes, not geographic
  country boundaries; they include some offshore/neighboring areas and do not
  establish that a photo was taken at the submitted coordinate.
- `freshness`: capture time is between 60 seconds in the future and
  `MAX_AGE_SECONDS` in the past, inclusive. This checks submitted metadata,
  not trusted camera attestation.
- `sharpness` and `exposure`: assess usability on an aspect-preserving grayscale
  thumbnail with a maximum side of 320 pixels.
- `exif_time`: checks DateTimeOriginal age and agreement within 120 seconds of
  submitted time. Honors OffsetTimeOriginal. Without it, the time is read as
  local time, because phones often write it that way: `America/Bogota` when the
  coordinate falls in the CO envelope and `America/Guatemala` in the GT envelope
  (the same lookup as `place`), otherwise the deployment zone `VERIFIER_LOCAL_TZ`.
  MX has several zones, so it uses the deployment zone. Exactly one zone is tried,
  never guessed from the submitted time, which the client controls. The envelopes
  also cover neighboring areas, and the coordinate itself is client-supplied.
  A camera without OffsetTimeOriginal whose clock does not show local time (for
  example, one set to UTC) is misread, so a photo that is hours old can look
  recent; only an explicit zone tells the two apart.
- `exif_gps`: valid DMS coordinates must be within 150 m of the submitted point.
  Missing time/GPS passes with `exif_missing` and detail `sin EXIF`; malformed
  present metadata fails. EXIF is neither trusted attestation nor proof of place.
- `screen_photo`: periodic-pattern hint on an independent 128-pixel grayscale
  thumbnail. Always passes; a suspected screen produces `possible_screen`.
- `category`: in heuristic mode `StubClassifier` accepts supported categories and
  always returns `detail: "no clasificado (sin modelo)"`, `code: "category_stub"`;
  a stub result is never evidence that a model recognized a street problem. In
  model mode see "Model mode" below.

`app/phash.py` computes a deterministic 64-bit difference hash: grayscale,
9x8 LANCZOS resize, compare each pixel with its right neighbor (`left > right`),
row-major bits, most significant bit first, exactly 16 lowercase hex digits.
The API handles duplicate comparison and appends its own check.
`app/checks/registry.py` orchestrates the checks using `CheckContext`. The image
is decoded/oriented once, and EXIF is normalized into frozen models with explicit
missing/invalid states in `app/metadata.py`. The 320-pixel, 128-pixel and hash
resizes are independent; thumbnails are never resized from each other.
All results retain stable names, codes and order.
Images are processed in memory and never persisted by this service. Application
logs contain no coordinates, filenames or image contents. Supplied commands
disable access logs; configure deployment proxies with the same privacy policy.

## Model mode: embedding category check

`VERIFIER_MODE=model` replaces the stub with `EmbeddingClassifier`
(`app/checks/embedding_classifier.py`): the photo and short texts per category
(`app/checks/category_prompts.py`, Spanish plus one English line, and a
"no problem" label with rooms, screenshots, intact streets and closed covers)
are embedded in one vector space; each label scores its best cosine similarity.
The check passes when the reported category is among the best `EMBEDDING_TOP_K`
labels and reaches `EMBEDDING_MIN_SIMILARITY`.

Providers (`app/embeddings/`, plain `httpx`, no SDK). **Google is the primary provider and the
default** (team decision 2026-12-03); Amazon stays selectable with `EMBEDDING_PROVIDER=amazon`:

| `EMBEDDING_PROVIDER` | Model | Key variable | Account requirement |
| --- | --- | --- | --- |
| `google` | `gemini-embedding-2` via the Gemini API (`x-goog-api-key`) | `GEMINI_API_KEY` | Paid tier only (Cloud Billing on the key's project). Never run model mode on a free-tier key: Google may use free-tier inputs to improve its products. |
| `amazon` | `amazon.nova-2-multimodal-embeddings-v1:0` via Bedrock InvokeModel (Bearer API key) | `AWS_BEARER_TOKEN_BEDROCK` | Paid AWS account with Bedrock access; per AWS, Bedrock does not use inputs to train models. |

Startup fails without the provider's key, without the redaction models (below),
and when the category texts cannot be embedded. During `/verify`, a provider failure answers `503 classifier_unavailable`;
the API then keeps the report pending. The provider receives a re-encoded JPEG
of at most 512 px without metadata, never coordinates or notes. Keys are
`SecretStr` and never logged. Check keys with `bash training/check_keys.sh`
(asks without echo); measure a provider with `training/compare_embeddings.py`.

```sh
read -rsp "Gemini-Key: " GEMINI_API_KEY; echo; export GEMINI_API_KEY
VERIFIER_MODE=model EMBEDDING_PROVIDER=google uv run uvicorn app.main:create_app \
  --factory --host 127.0.0.1 --port 8001 --no-access-log
```

### Local stack in model mode

`make dev-all MODEL=1` starts the verifier in model mode. It reads plain
`NAME=value` lines from the git-ignored `.local/verifier-model.env` (never
sourced; only `EMBEDDING_PROVIDER`, `GEMINI_API_KEY`, `AWS_BEARER_TOKEN_BEDROCK`
and `REDACTION_MODEL_DIR` reach the verifier) and expects the redaction models in
`.local/redaction-models` unless the file names another folder:

```sh
bash backend/verifier/training/download_redaction_models.sh .local/redaction-models
read -rsp "Gemini-Key: " k; echo
(umask 077; printf 'EMBEDDING_PROVIDER=google\nGEMINI_API_KEY=%s\n' "$k" > .local/verifier-model.env); unset k
make dev-all MODEL=1
```

Without `MODEL=1` the stack stays in heuristic mode and ignores the file. With a
free-tier key, send only synthetic or team photos taken with consent (see the
table above).

Privacy: in model mode every citizen photo leaves the server for Google or
Amazon (US regions). That needs the team's data-protection decision, a consent
line in the app before the first report and a note in the privacy text before
real use. Model mode must never run on a Gemini free-tier key (see the table).
What is sent: the API strips EXIF/GPS and re-encodes the photo; the verifier
hides faces and licence plates (below) and re-encodes it again at most 512 px.

### Face and licence-plate redaction

Before every embedding call, `app/redaction.py` (models in
`app/redaction_models.py`, imported only in model mode) detects faces and licence
plates on the full photo (on a copy of at most 1280 px, never smaller than what
is sent), grows each box by 15 % per side and fills it with its mean colour, so
no detail survives; the rest of the photo is unchanged. Category texts are not
photos and are sent without detection. If detection fails, the request answers
`503 classifier_unavailable` and nothing is sent.

| Detects | Model | Licence | Source |
| --- | --- | --- | --- |
| Faces | YuNet `face_detection_yunet_2023mar.onnx` (`cv2.FaceDetectorYN`) | MIT | [opencv_zoo](https://github.com/opencv/opencv_zoo/tree/main/models/face_detection_yunet) |
| Licence plates | `yolo-v9-t-640-license-plates-end2end.onnx` (`cv2.dnn`, whole frame plus 2 x 2 tiles) | MIT | [open-image-models](https://github.com/ankandrew/open-image-models) |

Licence check before production: the plate weights are released under MIT but
were trained with the GPL-3.0 YOLOv9 code; whether that reaches the weights is
not settled. The verifier image grows to about 440 MB with OpenCV.

Both run on the CPU with `opencv-python-headless`; a 4000 x 3000 photo takes
about 0.4 s. One lock guards both models, so detection runs one request at a
time (about 0.4-0.6 s each): enough for the pilot, but under load requests
queue and model-mode answers get slower; more throughput needs one detector per
worker process. The 2 x 2 plate tiles are cut from the 1280 px copy; each tile
(768 px) is still larger than the model's 640 px input, so cutting them from
the full photo would not show the model more detail. Plates that are smaller
than that need more tiles, at more CPU time per photo. The weights are not in this public repository. Download them and
check their pinned SHA-256 sums, then mount the folder read-only:

```sh
bash training/download_redaction_models.sh /srv/aldia/redaction
docker run --rm --network aldia --name verifier \
  -v /srv/aldia/redaction:/models/redaction:ro \
  -e VERIFIER_MODE=model -e EMBEDDING_PROVIDER=google -e GEMINI_API_KEY \
  aldia-verifier
```

The service refuses files with other checksums. Limits: detection is not
perfect. Very small, blurred, turned-away or covered faces and unusual or
partly hidden plates can be missed; thresholds favour recall, so some extra
patches (signs, posters, car parts) are hidden too. Other personal details
such as names on signs, house numbers, tattoos or distinctive clothing are not
looked for. Redaction lowers the risk; it does not replace the consent line and
the privacy note. To check the real models locally, point `REDACTION_MODEL_DIR`
at the download and `REDACTION_SAMPLES` at a folder outside the repo with
`faces/`, `plates/` and `none/` JPEGs, then run `uv run pytest`.

Training notebooks, data preparation and training scripts belong in
[`training/`](training/README.md). Runtime prediction code belongs in `app/`.
Keep model weights, datasets and photos outside this public repository; deploy
weights through a private artifact store or mounted volume. The Docker context
excludes `training/`.

## Verify and build

```sh
uv sync
uv run ruff check
uv run ruff format --check
uv run mypy app
uv run pytest

docker build -t aldia-verifier .
docker run --rm --network aldia --name verifier aldia-verifier
```

The Dockerfile uses a frozen, production-only uv environment in a multi-stage
image, runs as UID/GID 10001, and checks `/health`. No public port is published by
the example. `make test`, `make lint`, and `make fmt` provide local shortcuts.
There is no database and no migration step for this service. Tests use synthetic
images and exercise bounding boxes, freshness boundaries, invalid requests,
hash direction, image size, and model mode with fake provider responses
(`tests/test_embeddings.py`; no test calls a real provider).
