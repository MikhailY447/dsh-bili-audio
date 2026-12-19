"""Site-neutral yt-dlp wrapper used by the DSH plugin.

This module deliberately knows nothing about Bilibili. It accepts a ready URL,
generic yt-dlp options, and optional HTTP headers supplied by a site profile.
That keeps adding another site a profile/UI change instead of a downloader
rewrite.
"""

from __future__ import annotations

import dataclasses
import pathlib
import re
from collections.abc import Callable

import yt_dlp
from imageio_ffmpeg import get_ffmpeg_exe

FORMATS: tuple[str, ...] = ("m4a", "mp3", "opus", "wav", "mp4")
VIDEO_FORMATS = frozenset({"mp4"})
DEFAULT_NAMING = "%(title)s [%(id)s]"

_RATE_RE = re.compile(r"^\s*(\d+(?:\.\d+)?)\s*([kKmMgG]?)\s*$")
_RATE_UNITS = {"": 1, "k": 1_000, "m": 1_000_000, "g": 1_000_000_000}


class ExtractError(RuntimeError):
    """A failed operation carrying a stable machine-readable code."""

    def __init__(self, code: str, message: str) -> None:
        super().__init__(message)
        self.code = code

    def __str__(self) -> str:
        return f"[{self.code}] {super().__str__()}"


# Ordered: the first matching group wins, so put the specific ones first.
_RULES: tuple[tuple[str, tuple[str, ...]], ...] = (
    (
        "cookie-read",
        (
            "could not copy chrome cookie",
            "could not copy chromium cookie",
            "could not find chrome cookies",
            "failed to decrypt",
            "cannot decrypt",
            "cookie database",
        ),
    ),
    (
        "cookie-file",
        (
            "does not look like a netscape format cookies file",
            "invalid netscape format",
            "malformed cookies file",
            "invalid cookies file",
        ),
    ),
    (
        "auth-required",
        (
            "login",
            "log in",
            "sign in",
            "cookies",
            "members-only",
            "members only",
            "premium",
            "subscription",
            "only available to",
            "purchase",
            "could not copy chrome cookie",
        ),
    ),
    (
        "rate-limited",
        (
            "http error 412",
            "http error 429",
            "too many requests",
            "captcha",
        ),
    ),
    (
        "unavailable",
        (
            "private video",
            "video unavailable",
            "is unavailable",
            "has been deleted",
            "may be deleted",
            "deleted or geo-restricted",
            "geo-restricted",
            "does not exist",
            "not available in your country",
            "been removed",
            "requested format is not available",
        ),
    ),
    (
        "bad-input",
        (
            "unsupported url",
            "is not a valid url",
            "unable to extract",
            "no video formats found",
        ),
    ),
    (
        "network",
        (
            "timed out",
            "timeout",
            "connection",
            "getaddrinfo",
            "ssl",
            "network is unreachable",
            "remote end closed",
            "unable to download webpage",
        ),
    ),
)


def classify(exc: Exception) -> ExtractError:
    """Map a yt-dlp failure onto a stable code."""
    message = str(exc).strip() or exc.__class__.__name__
    lowered = message.lower()
    for code, needles in _RULES:
        if any(needle in lowered for needle in needles):
            return ExtractError(code, message)
    return ExtractError("unknown", message)


@dataclasses.dataclass(frozen=True)
class Extraction:
    """What ``extract`` produced, or the existing file it skipped."""

    file: pathlib.Path
    skipped: bool = False
    title: str | None = None
    duration: float | None = None

    @property
    def size(self) -> int:
        return self.file.stat().st_size


def parse_browser(value: str | tuple[str, ...] | None) -> tuple[str, ...] | None:
    """``"edge"`` / ``"edge:Profile 1"`` -> the tuple yt-dlp wants."""
    if not value:
        return None
    if isinstance(value, tuple):
        parts = tuple(str(part) for part in value if part)
    else:
        parts = tuple(part.strip() for part in str(value).split(":", 1) if part.strip())
    return parts or None


def parse_rate(value: str | int) -> int:
    """Turn ``"2M"`` / ``"500k"`` / ``2000000`` into bytes per second."""
    if isinstance(value, int):
        if value <= 0:
            raise ExtractError("bad-input", "rate limit must be positive")
        return value
    match = _RATE_RE.match(str(value))
    if not match:
        raise ExtractError("bad-input", f"cannot parse rate limit: {value!r}")
    amount, unit = match.groups()
    rate = int(float(amount) * _RATE_UNITS[unit.lower()])
    if rate <= 0:
        raise ExtractError("bad-input", "rate limit must be positive")
    return rate


def _ffmpeg_location() -> str:
    """The bundled ffmpeg executable itself.

    imageio-ffmpeg ships a versioned filename, so pointing yt-dlp at the
    directory would make it look for a plain ``ffmpeg`` and fail.
    """
    return get_ffmpeg_exe()


def _common_options(
    *,
    cookies: str | None,
    cookies_from_browser: str | tuple[str, ...] | None,
    naming: str,
    safe_names: bool,
    http_headers: dict[str, str] | None,
) -> dict:
    options: dict = {
        "quiet": True,
        "no_warnings": True,
        "noprogress": True,
        "noplaylist": True,
        "socket_timeout": 30,
        "retries": 3,
        "fragment_retries": 3,
        "extractor_retries": 3,
        "outtmpl": {"default": f"{naming}.%(ext)s"},
    }
    browser = parse_browser(cookies_from_browser)
    if browser:
        options["cookiesfrombrowser"] = browser
    elif cookies:
        options["cookiefile"] = cookies
    if http_headers:
        options["http_headers"] = dict(http_headers)
    if safe_names:
        # Windows rules only: strip illegal characters and reserved names but
        # keep Unicode titles.
        options["windowsfilenames"] = True
    return options


def _download_options(
    out: pathlib.Path,
    fmt: str,
    common: dict,
    *,
    limit_rate: int | None,
    rate_limit: bool,
    hook: Callable[[dict], None] | None = None,
) -> dict:
    options = dict(common)
    options.update(
        {
            "paths": {"home": str(out)},
            "ffmpeg_location": _ffmpeg_location(),
        }
    )
    if fmt in VIDEO_FORMATS:
        # Keep the picture: best video + best audio, muxed into one mp4.
        options["format"] = "bv*[ext=mp4]+ba[ext=m4a]/bv*+ba/b"
        options["merge_output_format"] = "mp4"
        options["postprocessors"] = [{"key": "FFmpegMetadata", "add_metadata": True}]
    else:
        options["format"] = "bestaudio/best"
        options["postprocessors"] = [
            {
                "key": "FFmpegExtractAudio",
                "preferredcodec": fmt,
                # Ignored for m4a: that path remuxes the original AAC stream.
                "preferredquality": "0" if fmt != "mp3" else "320",
            },
            {"key": "FFmpegMetadata", "add_metadata": True},
        ]
    if limit_rate:
        options["ratelimit"] = limit_rate
    if rate_limit:
        options["sleep_interval"] = 1
        options["max_sleep_interval"] = 3
    if hook is not None:
        options["progress_hooks"] = [hook]
        options["postprocessor_hooks"] = [hook]
    return options


def _open(options: dict) -> yt_dlp.YoutubeDL:
    return yt_dlp.YoutubeDL(options)


def _info_of(info: dict | None) -> dict:
    if not isinstance(info, dict):
        raise ExtractError("unavailable", "yt-dlp returned no metadata for this URL")
    return info


def probe(
    url: str,
    *,
    cookies: str | None = None,
    cookies_from_browser: str | tuple[str, ...] | None = None,
    http_headers: dict[str, str] | None = None,
) -> dict:
    """Read metadata without downloading anything."""
    url = str(url).strip()
    if not url:
        raise ExtractError("bad-input", "an empty URL was supplied")
    options = {
        "quiet": True,
        "no_warnings": True,
        "noplaylist": True,
        "skip_download": True,
        "socket_timeout": 30,
    }
    if http_headers:
        options["http_headers"] = dict(http_headers)
    browser = parse_browser(cookies_from_browser)
    if browser:
        options["cookiesfrombrowser"] = browser
    elif cookies:
        options["cookiefile"] = cookies
    try:
        with _open(options) as ydl:
            info = _info_of(ydl.extract_info(url, download=False))
    except ExtractError:
        raise
    except yt_dlp.utils.DownloadError as exc:
        raise classify(exc) from exc
    except yt_dlp.utils.YoutubeDLError as exc:
        raise classify(exc) from exc
    return {
        "id": info.get("id"),
        "title": info.get("title"),
        "uploader": info.get("uploader") or info.get("channel"),
        "duration": info.get("duration"),
        "webpage_url": info.get("webpage_url"),
        "is_playlist": info.get("_type") == "playlist",
    }


def extract(
    url: str,
    out_dir: str | pathlib.Path = ".",
    fmt: str = "m4a",
    *,
    cookies: str | None = None,
    cookies_from_browser: str | tuple[str, ...] | None = None,
    naming: str = DEFAULT_NAMING,
    limit_rate: int | str | None = None,
    rate_limit: bool = True,
    skip_existing: bool = False,
    safe_names: bool = False,
    http_headers: dict[str, str] | None = None,
    hook: Callable[[dict], None] | None = None,
) -> Extraction:
    """Download one audio track (or the whole video for ``fmt="mp4"``)."""
    if fmt not in FORMATS:
        raise ExtractError(
            "bad-format", f"unsupported format {fmt!r}; choose one of {', '.join(FORMATS)}"
        )
    url = str(url).strip()
    if not url:
        raise ExtractError("bad-input", "an empty URL was supplied")

    rate = parse_rate(limit_rate) if limit_rate else None
    out = pathlib.Path(out_dir).expanduser().resolve()
    try:
        out.mkdir(parents=True, exist_ok=True)
    except OSError as exc:
        raise ExtractError("bad-output", f"cannot use the output directory: {exc}") from exc

    common = _common_options(
        cookies=cookies,
        cookies_from_browser=cookies_from_browser,
        naming=naming,
        safe_names=safe_names,
        http_headers=http_headers,
    )
    options = _download_options(
        out, fmt, common, limit_rate=rate, rate_limit=rate_limit, hook=hook
    )

    if skip_existing:
        planned, planned_info = _planned(url, options)
        existing = _existing_file(planned)
        if existing is not None:
            return Extraction(
                file=existing,
                skipped=True,
                title=planned_info.get("title"),
                duration=planned_info.get("duration"),
            )

    try:
        with _open(options) as ydl:
            info = _info_of(ydl.extract_info(url, download=True))
            fallback = pathlib.Path(ydl.prepare_filename(info))
    except ExtractError:
        raise
    except yt_dlp.utils.DownloadError as exc:
        raise classify(exc) from exc
    except yt_dlp.utils.YoutubeDLError as exc:
        raise classify(exc) from exc

    final = _final_path(info, fallback)
    return Extraction(
        file=final,
        title=info.get("title"),
        duration=info.get("duration"),
    )


def _planned(url: str, options: dict) -> tuple[pathlib.Path, dict]:
    """Recreate the exact path yt-dlp will write, without downloading."""
    probe_options = dict(options)
    probe_options["skip_download"] = True
    try:
        with _open(probe_options) as ydl:
            info = _info_of(ydl.extract_info(url, download=False))
            return pathlib.Path(ydl.prepare_filename(info)), info
    except ExtractError:
        raise
    except yt_dlp.utils.YoutubeDLError as exc:
        raise classify(exc) from exc


def _existing_file(planned: pathlib.Path) -> pathlib.Path | None:
    if planned.exists():
        return planned
    for candidate in sorted(planned.parent.glob(planned.stem + ".*")):
        if candidate.is_file() and candidate.suffix not in {".part", ".ytdl"}:
            return candidate
    return None


def _final_path(info: dict, fallback: pathlib.Path) -> pathlib.Path:
    """Post-processors rename the file, so trust ``requested_downloads`` first."""
    downloads = info.get("requested_downloads") or []
    for entry in downloads:
        path = entry.get("filepath") if isinstance(entry, dict) else None
        if path and pathlib.Path(path).exists():
            return pathlib.Path(path)
    if fallback.exists():
        return fallback
    for candidate in sorted(fallback.parent.glob(fallback.stem + ".*")):
        if candidate.is_file() and candidate.suffix not in {".part", ".ytdl"}:
            return candidate
    raise ExtractError(
        "missing-output",
        f"the download finished but no file was found next to {fallback}",
    )
