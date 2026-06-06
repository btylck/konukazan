from __future__ import annotations

import json
import re
import subprocess
import sys
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
OUT_JSON = ROOT / "scripts" / "real_videos.json"
OUT_JS = ROOT / "src" / "data" / "videos.js"

ALLOWED_CHANNEL_WORDS = [
    "tonguç",
    "hocalara geldik",
    "benim hocam",
]

SEED_URLS = [
    "https://www.youtube.com/watch?v=-PD_2fXIjqQ",
    "https://www.youtube.com/watch?v=-lN4T-chVxM",
    "https://www.youtube.com/watch?v=FFkDUH5YdIo",
    "https://www.youtube.com/watch?v=PRkrAoKpB_M",
    "https://www.youtube.com/watch?v=uJFNLqk8GOA",
]

TOPICS = {
    "Türkçe": [
        "fiilde çatı", "fiilimsiler", "anlatım bozukluğu", "paragraf", "sözel mantık",
        "noktalama", "yazım kuralları", "metin türleri", "cümle türleri", "cümlenin ögeleri",
    ],
    "Matematik": [
        "kareköklü ifadeler", "üslü sayılar", "çarpanlar katlar", "cebirsel ifadeler",
        "eşitsizlikler", "doğrusal denklemler", "basit olasılık", "üçgenler",
    ],
    "Fen Bilimleri": [
        "basınç", "dna genetik kod", "mevsimler iklim", "elektrik", "adaptasyon",
        "madde ve endüstri", "basit makineler", "enerji dönüşümleri",
    ],
    "İngilizce": [
        "friendship", "teen life", "in the kitchen", "on the phone", "the internet",
    ],
    "İnkılap Tarihi": [
        "milli mücadele", "bir kahraman doğuyor", "milli uyanış", "atatürkçülük",
        "demokratikleşme", "dış politika",
    ],
    "Din Kültürü": [
        "zekat sadaka", "kader inancı", "din ve hayat", "hz muhammed", "kur'an",
    ],
}

CHANNEL_QUERIES = [
    "Tonguç 8.sınıf {subject} {topic} 2026",
    "Tonguç LGS {subject} {topic} 2025",
    "Tonguç yazılı kampı {subject} {topic}",
    "Hocalara Geldik 8.sınıf {subject} {topic}",
    "Hocalara Geldik LGS {topic}",
    "Benim Hocam LGS {subject} {topic}",
    "Benim Hocam 8.sınıf {topic}",
]

EXTRA_QUERIES = [
    "Tonguç 8.sınıf Türkçe fiilde çatı",
    "Tonguç anlatım bozukluğu 2026",
    "Tonguç paragraf 2025",
    "Hocalara Geldik kareköklü ifadeler",
    "Hocalara Geldik basınç konusu",
    "Benim Hocam LGS paragraf",
    "Tonguç yazılı kampı 2025",
    "Tonguç 8.sınıf matematik 2026",
    "Hocalara Geldik yeni nesil soru",
    "Benim Hocam fiilimsiler",
    "Tonguç LGS son tekrar Türkçe",
    "Tonguç LGS son tekrar Matematik",
    "Tonguç LGS son tekrar Fen",
    "Hocalara Geldik LGS kampı",
    "Benim Hocam LGS tekrar kampı",
]

TOPIC_IDS = {
    "Fiilde Çatı": "fiilde-cati",
    "Fiilimsiler": "fiilimsiler",
    "Anlatım Bozukluğu": "anlatim-bozuklugu",
    "Paragraf": "paragrafta-anlam",
    "Sözel Mantık": "paragrafta-anlam",
    "Noktalama": "noktalama-isaretleri",
    "Yazım Kuralları": "yazim-kurallari",
    "Metin Türleri": "metin-turleri",
    "Cümle Türleri": "cumle-turleri",
    "Cümlenin Ögeleri": "cumle-turleri",
    "Kareköklü İfadeler": "karekoklu-ifadeler",
    "Üslü Sayılar": "uslu-ifadeler",
    "Çarpanlar": "carpanlar-katlar",
    "Cebirsel İfadeler": "cebirsel-ifadeler",
    "Eşitsizlikler": "esitsizlikler",
    "Doğrusal Denklemler": "dogrusal-denklemler",
    "Basit Olasılık": "basit-olasilik",
    "Üçgenler": "ucgenler",
    "Basınç": "basinc",
    "DNA": "dna-genetik-kod",
    "Mevsimler": "mevsimler-iklim",
    "Elektrik": "elektrik-yukleri",
    "Adaptasyon": "dna-genetik-kod",
    "Madde ve Endüstri": "madde-endustri",
    "Basit Makineler": "basit-makineler",
    "Enerji Dönüşümleri": "enerji-donusumleri",
    "Friendship": "friendship",
    "Teen Life": "teen-life",
    "In The Kitchen": "in-the-kitchen",
    "Milli Mücadele": "milli-mucadele",
    "Bir Kahraman Doğuyor": "bir-kahraman-doguyor",
    "Milli Uyanış": "milli-uyanis",
    "Atatürkçülük": "ataturkculuk",
    "Demokratikleşme": "demokratiklesme",
    "Dış Politika": "dis-politika",
}


def run_ytdlp(args: list[str]) -> str:
    command = [sys.executable, "-m", "yt_dlp", *args]
    result = subprocess.run(command, cwd=ROOT, capture_output=True, text=True, encoding="utf-8", errors="replace", timeout=90)
    if result.returncode != 0:
      return ""
    return result.stdout


def allowed_channel(name: str) -> bool:
    lower = (name or "").lower()
    return any(word in lower for word in ALLOWED_CHANNEL_WORDS)


def clean_title(title: str) -> str:
    title = re.sub(r"\s+", " ", title or "").strip()
    return title.replace('"', "'")


def classify(title: str, query_subject: str = "") -> tuple[str, str, str, str]:
    lower = title.lower()
    subject = query_subject or "Türkçe"
    topic = "LGS Tekrar"
    for s, terms in TOPICS.items():
        for term in terms:
            if term.lower() in lower:
                subject = s
                topic = topic_name(term)
                break
        if topic != "LGS Tekrar":
            break
    if "din" in lower or "kültür" in lower or "zekat" in lower or "kader" in lower:
        subject = "Din Kültürü"
    if "inkılap" in lower or "atatürk" in lower or "milli" in lower:
        subject = "İnkılap Tarihi"

    if "yazılı" in lower:
        vtype = "Yazılı hazırlık"
    elif "soru" in lower or "yeni nesil" in lower:
        vtype = "Soru çözümü" if "yeni nesil" not in lower else "Yeni nesil soru"
    elif "kamp" in lower or "tekrar" in lower:
        vtype = "LGS hazırlık"
    else:
        vtype = "Konu anlatımı"

    difficulty = "Zor" if any(x in lower for x in ["zor", "yeni nesil", "deneme"]) else "Orta" if any(x in lower for x in ["lgs", "soru", "kamp"]) else "Kolay"
    return subject, topic, vtype, difficulty


def topic_name(term: str) -> str:
    mapping = {
        "fiilde çatı": "Fiilde Çatı",
        "fiilimsiler": "Fiilimsiler",
        "anlatım bozukluğu": "Anlatım Bozukluğu",
        "paragraf": "Paragraf",
        "sözel mantık": "Sözel Mantık",
        "noktalama": "Noktalama",
        "yazım kuralları": "Yazım Kuralları",
        "metin türleri": "Metin Türleri",
        "cümle türleri": "Cümle Türleri",
        "cümlenin ögeleri": "Cümlenin Ögeleri",
        "kareköklü ifadeler": "Kareköklü İfadeler",
        "üslü sayılar": "Üslü Sayılar",
        "çarpanlar katlar": "Çarpanlar",
        "cebirsel ifadeler": "Cebirsel İfadeler",
        "eşitsizlikler": "Eşitsizlikler",
        "doğrusal denklemler": "Doğrusal Denklemler",
        "basit olasılık": "Basit Olasılık",
        "üçgenler": "Üçgenler",
        "basınç": "Basınç",
        "dna genetik kod": "DNA",
        "mevsimler iklim": "Mevsimler",
        "elektrik": "Elektrik",
        "adaptasyon": "Adaptasyon",
        "madde ve endüstri": "Madde ve Endüstri",
        "basit makineler": "Basit Makineler",
        "enerji dönüşümleri": "Enerji Dönüşümleri",
        "friendship": "Friendship",
        "teen life": "Teen Life",
        "in the kitchen": "In The Kitchen",
        "milli mücadele": "Milli Mücadele",
        "bir kahraman doğuyor": "Bir Kahraman Doğuyor",
        "milli uyanış": "Milli Uyanış",
        "atatürkçülük": "Atatürkçülük",
        "demokratikleşme": "Demokratikleşme",
        "dış politika": "Dış Politika",
        "zekat sadaka": "Zekat ve Sadaka",
        "kader inancı": "Kader İnancı",
        "din ve hayat": "Din ve Hayat",
        "hz muhammed": "Hz. Muhammed",
        "kur'an": "Kur'an",
    }
    return mapping.get(term.lower(), term.title())


def make_video(entry: dict, query_subject: str = "") -> dict | None:
    vid = entry.get("id")
    title = clean_title(entry.get("title", ""))
    channel = entry.get("channel") or entry.get("uploader") or ""
    if not vid or not title or not allowed_channel(channel):
        return None
    lowered = title.lower()
    bad_words = ["şarkı", "müzik", "fragman", "film", "komik", "challenge"]
    if any(word in lowered for word in bad_words):
        return None
    subject, topic, vtype, difficulty = classify(title, query_subject)
    duration_sec = int(entry.get("duration") or 0)
    return {
        "id": re.sub(r"[^a-zA-Z0-9_-]", "-", vid),
        "title": title,
        "channel": channel,
        "grade": "8. sınıf" if "8" in title or "lgs" in lowered else "8. sınıf",
        "subject": subject,
        "topic": topic,
        "topicId": TOPIC_IDS.get(topic, "fiilde-cati"),
        "type": vtype,
        "durationMin": max(1, round(duration_sec / 60)) if duration_sec else 10,
        "youtubeUrl": f"https://www.youtube.com/watch?v={vid}",
        "embedUrl": f"https://www.youtube.com/embed/{vid}",
        "thumbnailUrl": f"https://img.youtube.com/vi/{vid}/hqdefault.jpg",
        "tags": sorted({subject, topic, "LGS", vtype, "2025-2026"}),
        "recommended": False,
        "difficulty": difficulty,
        "description": f"{channel} kanalından {topic} için gerçek YouTube ders videosu.",
    }


def search_entries(query: str, limit: int = 12) -> list[dict]:
    stdout = run_ytdlp(["--quiet", "--skip-download", "--flat-playlist", "--dump-json", f"ytsearch{limit}:{query}"])
    entries = []
    for line in stdout.splitlines():
        line = line.strip()
        if not line:
            continue
        try:
            entries.append(json.loads(line))
        except json.JSONDecodeError:
            pass
    return entries


def fetch_seed(url: str) -> dict | None:
    stdout = run_ytdlp(["--quiet", "--skip-download", "--dump-json", url])
    if not stdout.strip():
        return None
    try:
        return json.loads(stdout.splitlines()[-1])
    except json.JSONDecodeError:
        return None


def main() -> None:
    videos: dict[str, dict] = {}
    for url in SEED_URLS:
        entry = fetch_seed(url)
        if entry:
            video = make_video(entry)
            if video:
                videos[video["id"]] = video

    subject_targets = {
        "Türkçe": 45,
        "Matematik": 38,
        "Fen Bilimleri": 34,
        "İngilizce": 18,
        "İnkılap Tarihi": 18,
        "Din Kültürü": 15,
    }

    for query in EXTRA_QUERIES:
        query_subject = next((subject for subject in TOPICS if subject.lower() in query.lower()), "")
        for entry in search_entries(query, 8):
            video = make_video(entry, query_subject)
            if video:
                videos[video["id"]] = video

    for subject, topic_list in TOPICS.items():
        before_subject = 0
        for topic in topic_list:
            for template in CHANNEL_QUERIES:
                current_subject_count = sum(1 for video in videos.values() if video["subject"] == subject)
                if current_subject_count >= subject_targets[subject]:
                    break
                query = template.format(subject=subject, topic=topic)
                before = len(videos)
                print(f"[{subject}] {query}")
                for entry in search_entries(query, 8):
                    video = make_video(entry, subject)
                    if video:
                        videos[video["id"]] = video
                before_subject += len(videos) - before
            if sum(1 for video in videos.values() if video["subject"] == subject) >= subject_targets[subject]:
                break

    result = list(videos.values())
    for i, video in enumerate(result[:18]):
        video["recommended"] = i < 8
    OUT_JSON.write_text(json.dumps(result, ensure_ascii=False, indent=2), encoding="utf-8")

    channels = sorted({video["channel"] for video in result})
    types = ["Kısa tekrar", "Konu anlatımı", "Soru çözümü", "LGS hazırlık", "Yeni nesil soru", "Yazılı hazırlık"]
    js = (
        "export const lessonVideos = "
        + json.dumps(result, ensure_ascii=False, indent=2)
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
    print(f"Wrote {len(result)} videos to {OUT_JS}")


if __name__ == "__main__":
    main()
