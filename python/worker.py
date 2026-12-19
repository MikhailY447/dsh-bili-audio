"""JSON-lines worker around the site-neutral yt-dlp engine.

The Host writes one JSON request on stdin and reads JSON objects on stdout.
Anything yt-dlp itself might print is redirected to stderr so stdout stays a
clean protocol stream.
"""

from __future__ import annotations

import json
import os
import sys
import time

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

import ytdlp_engine  # noqa: E402


def _write(stream, payload: dict) -> None:
    stream.write(json.dumps(payload, ensure_ascii=False, separators=(",", ":")) + "\n")
    stream.flush()


def _emit(stream, payload: dict) -> None:
    _write(stream, payload)


def _progress_hook(stream):
    last = {"at": 0.0}

    def hook(info: dict) -> None:
        if not isinstance(info, dict):
            return
        info_dict = info.get("info_dict") if isinstance(info.get("info_dict"), dict) else {}
        title = info_dict.get("title") or info.get("title")
        if title is not None:
            title = str(title)
        status = info.get("status")
        now = time.monotonic()

        if info.get("postprocessor"):
            _emit(
                stream,
                {
                    "type": "event",
                    "event": "progress",
                    "data": {
                        "phase": "processing",
                        "title": title,
                        "postprocessor": str(info.get("postprocessor")),
                        "status": status,
                    },
                },
            )
            return

        if status == "downloading":
            if now - last["at"] < 0.25:
                return
            last["at"] = now
            total = info.get("total_bytes") or info.get("total_bytes_estimate") or 0
            done = info.get("downloaded_bytes") or 0
            percent = min(done / total, 1.0) * 100 if total else None
            _emit(
                stream,
                {
                    "type": "event",
                    "event": "progress",
                    "data": {
                        "phase": "downloading",
                        "title": title,
                        "status": status,
                        "downloadedBytes": int(done or 0),
                        "totalBytes": int(total or 0),
                        "speed": info.get("speed"),
                        "eta": info.get("eta"),
                        "percent": percent,
                        "fragmentIndex": info.get("fragment_index"),
                        "fragmentCount": info.get("fragment_count"),
                    },
                },
            )
            return

        if status == "finished":
            _emit(
                stream,
                {
                    "type": "event",
                    "event": "progress",
                    "data": {"phase": "finished", "title": title, "status": status},
                },
            )

    return hook


def _extract_request(request: dict, stream) -> dict:
    action = request.get("action")
    url = str(request.get("url") or "").strip()
    if action == "probe":
        info = ytdlp_engine.probe(
            url,
            cookies=request.get("cookies") or None,
            cookies_from_browser=request.get("cookiesFromBrowser") or None,
            http_headers=request.get("httpHeaders") or None,
        )
        return {"type": "result", "result": info}
    if action == "extract":
        result = ytdlp_engine.extract(
            url,
            request.get("outDir") or ".",
            request.get("format") or "m4a",
            cookies=request.get("cookies") or None,
            cookies_from_browser=request.get("cookiesFromBrowser") or None,
            naming=request.get("naming") or ytdlp_engine.DEFAULT_NAMING,
            limit_rate=request.get("limitRate") or None,
            rate_limit=request.get("rateLimit", True),
            skip_existing=bool(request.get("skipExisting")),
            safe_names=bool(request.get("safeNames")),
            http_headers=request.get("httpHeaders") or None,
            hook=_progress_hook(stream),
        )
        return {
            "type": "result",
            "result": {
                "file": str(result.file),
                "size": result.size,
                "skipped": result.skipped,
                "title": result.title,
                "duration": result.duration,
            },
        }
    raise ytdlp_engine.ExtractError("bad-request", f"unsupported action: {action!r}")


def main() -> int:
    protocol = sys.stdout
    try:
        if hasattr(protocol, "reconfigure"):
            protocol.reconfigure(encoding="utf-8", newline="\n")
    except Exception:
        pass
    # Keep the protocol stream private; yt-dlp and libraries cannot corrupt it.
    sys.stdout = sys.stderr

    try:
        raw = sys.stdin.buffer.read().decode("utf-8")
        request = json.loads(raw) if raw.strip() else {}
        if not isinstance(request, dict):
            raise ytdlp_engine.ExtractError("bad-request", "request must be a JSON object")
    except ytdlp_engine.ExtractError as exc:
        _emit(protocol, {"type": "error", "code": exc.code, "message": str(exc.args[0])})
        return 2
    except Exception as exc:
        _emit(
            protocol,
            {"type": "error", "code": "bad-request", "message": f"{type(exc).__name__}: {exc}"},
        )
        return 2

    try:
        payload = _extract_request(request, protocol)
    except ytdlp_engine.ExtractError as exc:
        _emit(protocol, {"type": "error", "code": exc.code, "message": str(exc.args[0])})
        return 0
    except Exception as exc:
        _emit(
            protocol,
            {
                "type": "error",
                "code": "unknown",
                "message": f"{type(exc).__name__}: {exc}",
            },
        )
        return 0

    _write(protocol, payload)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
