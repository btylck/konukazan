from __future__ import annotations

import json
import re
from pathlib import Path
from typing import Any


ROOT = Path(__file__).resolve().parents[1]
OUT_JS = ROOT / "src" / "data" / "videos.js"
ALLOWED_GRADES = {"5. sınıf", "6. sınıf", "7. sınıf", "8. sınıf"}
ALLOWED_CHANNEL_PATTERNS = [
    "tonguç lgs",
    "tonguç akademi",
    "hocalara geldik 8",
    "hocalara geldik",
    "benim hocam",
]
DISALLOWED_CHANNEL_PATTERNS = [
    "tonguç 4",
    "tonguç 5",
    "tonguç 6",
    "tonguç 7",
    "tonguç 9",
    "tonguç 10",
    "hocalara geldik 9",
    "hocalara geldik 10",
]


def repair_mojibake(value: Any) -> Any:
    if isinstance(value, str):
        try:
            repaired = value.encode("latin1").decode("utf-8")
        except UnicodeEncodeError:
            repaired = value
        except UnicodeDecodeError:
            repaired = value
        return repaired
    if isinstance(value, list):
        return [repair_mojibake(item) for item in value]
    if isinstance(value, dict):
        return {key: repair_mojibake(item) for key, item in value.items()}
    return value


def infer_grade(video: dict) -> str:
    text = f"{video.get('title', '')} {video.get('channel', '')}".lower()
    patterns = [
        (r"5\.\s*sınıf|5\.\s*sinif|5\.sınıf|5\.sinif", "5. sınıf"),
        (r"6\.\s*sınıf|6\.\s*sinif|6\.sınıf|6\.sinif", "6. sınıf"),
        (r"7\.\s*sınıf|7\.\s*sinif|7\.sınıf|7\.sinif", "7. sınıf"),
        (r"8\.\s*sınıf|8\.\s*sinif|8\.sınıf|8\.sinif|lgs", "8. sınıf"),
    ]
    for pattern, grade in patterns:
        if re.search(pattern, text):
            return grade
    current = video.get("grade")
    return current if current in ALLOWED_GRADES else "8. sınıf"


def duration_label(video: dict) -> str:
    minutes = int(video.get("durationMin") or 0)
    if minutes <= 0:
        return "Süre bilgisi yok"
    return f"{minutes} dk"


def is_allowed_channel(video: dict) -> bool:
    channel = str(video.get("channel", "")).lower()
    if any(pattern in channel for pattern in DISALLOWED_CHANNEL_PATTERNS):
        return False
    return any(pattern in channel for pattern in ALLOWED_CHANNEL_PATTERNS)


def main() -> None:
    text = OUT_JS.read_text(encoding="utf-8")
    match = re.search(r"export const lessonVideos = ([\s\S]*?);\r?\n\r?\nexport const videoChannels", text)
    if not match:
        raise RuntimeError("lessonVideos not found")

    raw_videos = json.loads(match.group(1))
    repaired_videos = [repair_mojibake(video) for video in raw_videos]
    normalized: list[dict] = []

    seen_ids: set[str] = set()
    for video in repaired_videos:
        video_id = video.get("id")
        if not video_id or video_id in seen_ids:
            continue
        if not is_allowed_channel(video):
            continue

        video["grade"] = infer_grade(video)
        if video["grade"] not in ALLOWED_GRADES:
            continue

        video["duration"] = duration_label(video)
        video["recommended"] = len(normalized) < 12
        video["sourceNote"] = "Video ilgili YouTube kanalına aittir; KonuKazan sadece embed ve öneri akışı sunar."
        normalized.append(video)
        seen_ids.add(video_id)

    channels = sorted({video["channel"] for video in normalized})
    types = sorted({video["type"] for video in normalized})
    js = (
        "export const lessonVideos = "
        + json.dumps(normalized, ensure_ascii=False, indent=2)
        + ";\n\n"
        + "export const videoChannels = "
        + json.dumps(channels, ensure_ascii=False, indent=2)
        + ";\n"
        + "export const videoTypes = "
        + json.dumps(types, ensure_ascii=False, indent=2)
        + ";\n"
        + "export const durationFilters = [\n"
        + "  { id: \"all\", label: \"Tüm süreler\" },\n"
        + "  { id: \"0-5\", label: \"0-5 dk\", min: 0, max: 5 },\n"
        + "  { id: \"5-10\", label: \"5-10 dk\", min: 5, max: 10 },\n"
        + "  { id: \"10-20\", label: \"10-20 dk\", min: 10, max: 20 },\n"
        + "  { id: \"20+\", label: \"20+ dk\", min: 20, max: Infinity },\n"
        + "];\n"
    )
    OUT_JS.write_text(js, encoding="utf-8")
    print(f"Normalized {len(normalized)} videos")


if __name__ == "__main__":
    main()
