from __future__ import annotations

import math
from pathlib import Path

from PIL import Image, ImageDraw, ImageEnhance, ImageFilter, ImageFont


ROOT = Path(__file__).resolve().parents[1]
OUT_DIR = ROOT / "public" / "videos"
OUT_DIR.mkdir(parents=True, exist_ok=True)

WIDTH, HEIGHT = 960, 540
FPS = 12
DURATION = 20
FRAME_COUNT = FPS * DURATION

BLUE = (37, 99, 235)
CYAN = (6, 182, 212)
PURPLE = (124, 58, 237)
GREEN = (34, 197, 94)
ORANGE = (251, 146, 60)
YELLOW = (250, 204, 21)
INK = (15, 23, 42)
SLATE = (71, 85, 105)
WHITE = (255, 255, 255)


def font(name: str, size: int) -> ImageFont.FreeTypeFont:
    candidates = [
        Path("C:/Windows/Fonts") / name,
        Path("C:/Windows/Fonts/segoeui.ttf"),
        Path("C:/Windows/Fonts/arial.ttf"),
    ]
    for candidate in candidates:
        if candidate.exists():
            return ImageFont.truetype(str(candidate), size)
    return ImageFont.load_default()


FONT = font("segoeui.ttf", 24)
BOLD = font("segoeuib.ttf", 24)
BLACK = font("arialbd.ttf", 24)


def ease(x: float) -> float:
    x = max(0.0, min(1.0, x))
    return 1 - (1 - x) ** 3


def lerp(a: float, b: float, t: float) -> float:
    return a + (b - a) * t


def mix(c1: tuple[int, int, int], c2: tuple[int, int, int], t: float) -> tuple[int, int, int]:
    return tuple(int(lerp(a, b, t)) for a, b in zip(c1, c2))


def rounded(draw: ImageDraw.ImageDraw, box, radius, fill, outline=None, width=1):
    draw.rounded_rectangle(box, radius=radius, fill=fill, outline=outline, width=width)


def text(draw: ImageDraw.ImageDraw, xy, value, size=24, fill=INK, bold=False, anchor=None):
    draw.text(xy, value, font=BLACK if bold else FONT if size == 24 else font("arialbd.ttf" if bold else "segoeui.ttf", size), fill=fill, anchor=anchor)


def text_center(draw: ImageDraw.ImageDraw, y, value, size=42, fill=INK, bold=True):
    draw.text((WIDTH // 2, y), value, font=font("arialbd.ttf" if bold else "segoeui.ttf", size), fill=fill, anchor="mm")


def build_base_bg() -> Image.Image:
    img = Image.new("RGB", (WIDTH, HEIGHT), (248, 250, 252))
    px = img.load()
    for y in range(HEIGHT):
        for x in range(WIDTH):
            nx = x / WIDTH
            ny = y / HEIGHT
            base = mix((239, 246, 255), (250, 245, 255), nx * 0.7 + ny * 0.3)
            glow1 = max(0, 1 - math.hypot(nx - 0.12, ny - 0.15) / 0.48)
            glow2 = max(0, 1 - math.hypot(nx - 0.86, ny - 0.18) / 0.42)
            glow3 = max(0, 1 - math.hypot(nx - 0.52, ny - 0.92) / 0.55)
            c = base
            c = mix(c, (186, 230, 253), glow1 * 0.45)
            c = mix(c, (221, 214, 254), glow2 * 0.38)
            c = mix(c, (207, 250, 254), glow3 * 0.24)
            px[x, y] = c
    return img.convert("RGBA")


BASE_BG = build_base_bg()


def gradient_bg(t: float) -> Image.Image:
    img = BASE_BG.copy()
    overlay = Image.new("RGBA", (WIDTH, HEIGHT), (0, 0, 0, 0))
    od = ImageDraw.Draw(overlay)
    for i in range(18):
        x = int((i * 97 + 40 + 20 * math.sin(t * 3 + i)) % WIDTH)
        y = int((i * 53 + 30 + 18 * math.cos(t * 2 + i)) % HEIGHT)
        od.ellipse((x, y, x + 3, y + 3), fill=(37, 99, 235, 42))
    return Image.alpha_composite(img, overlay)


def paste_mascot(frame: Image.Image, x: int, y: int, size: int, opacity=255):
    path = ROOT / "public" / "images" / "konukazan-profile.png"
    mascot = Image.open(path).convert("RGBA")
    mascot.thumbnail((size, size), Image.Resampling.LANCZOS)
    if opacity < 255:
        alpha = mascot.getchannel("A")
        mascot.putalpha(ImageEnhance.Brightness(alpha).enhance(opacity / 255))
    frame.alpha_composite(mascot, (x, y))


def card(draw, box, radius=28, fill=(255, 255, 255, 220), outline=(255, 255, 255, 190)):
    shadow = Image.new("RGBA", (WIDTH, HEIGHT), (0, 0, 0, 0))
    sd = ImageDraw.Draw(shadow)
    sx1, sy1, sx2, sy2 = box
    sd.rounded_rectangle((sx1, sy1 + 10, sx2, sy2 + 18), radius=radius, fill=(15, 23, 42, 22))
    return shadow


def draw_glass(frame, box, radius=28, fill=(255, 255, 255, 214)):
    shadow = Image.new("RGBA", (WIDTH, HEIGHT), (0, 0, 0, 0))
    sd = ImageDraw.Draw(shadow)
    x1, y1, x2, y2 = box
    sd.rounded_rectangle((x1, y1 + 10, x2, y2 + 18), radius=radius, fill=(15, 23, 42, 24))
    shadow = shadow.filter(ImageFilter.GaussianBlur(12))
    frame.alpha_composite(shadow)
    d = ImageDraw.Draw(frame)
    d.rounded_rectangle(box, radius=radius, fill=fill, outline=(255, 255, 255, 210), width=2)


def pill(draw, box, label, color=BLUE):
    draw.rounded_rectangle(box, radius=999, fill=(*color, 22), outline=(*color, 60), width=1)
    draw.text(((box[0] + box[2]) // 2, (box[1] + box[3]) // 2), label, font=font("arialbd.ttf", 17), fill=color, anchor="mm")


def draw_intro(frame, p):
    d = ImageDraw.Draw(frame)
    scale = ease(p)
    paste_mascot(frame, int(92 - (1 - scale) * 40), 126, int(290 + scale * 20))
    pill(d, (430, 104, 650, 140), "LGS için oyunlaştırılmış çalışma", BLUE)
    d.text((430, 175), "KonuKazan", font=font("arialbd.ttf", 62), fill=INK)
    d.text((433, 250), "Konuları öğren,", font=font("arialbd.ttf", 39), fill=BLUE)
    d.text((433, 296), "başarıyı kazan.", font=font("arialbd.ttf", 39), fill=PURPLE)
    d.text((436, 360), "Günlük görevler, testler, yanlışlardan öğrenme ve AI Koç tek akışta.", font=font("segoeui.ttf", 22), fill=SLATE)


def draw_dashboard(frame, p):
    d = ImageDraw.Draw(frame)
    text_center(d, 62, "Her gün net bir çalışma planı", 38)
    draw_glass(frame, (90, 112, 870, 438), 36)
    d.rounded_rectangle((120, 142, 520, 270), radius=28, fill=BLUE)
    d.text((150, 170), "Bugün 1 konu kazanalım mı?", font=font("arialbd.ttf", 29), fill=WHITE)
    d.text((150, 218), "Seviye 8 · 2500/2800 XP", font=font("arialbd.ttf", 18), fill=(219, 234, 254))
    d.rounded_rectangle((150, 246, 470, 260), radius=10, fill=(255, 255, 255, 70))
    d.rounded_rectangle((150, 246, int(150 + 320 * ease(p)), 260), radius=10, fill=CYAN)
    for i, (name, xp, col) in enumerate([("Türkçe mini tekrar", "+20 XP", CYAN), ("Matematik hızlı görev", "+30 XP", PURPLE), ("Yanlış avı", "+40 XP", GREEN)]):
        y = 305 + i * 42
        d.rounded_rectangle((125, y, 520, y + 30), radius=15, fill=(248, 250, 252), outline=(226, 232, 240))
        d.text((146, y + 6), name, font=font("arialbd.ttf", 16), fill=INK)
        d.text((430, y + 6), xp, font=font("arialbd.ttf", 16), fill=col)
    paste_mascot(frame, 600, 160, 190)
    d.text((620, 372), "AI Koç: Bugün Fiilde Çatı ile başla.", font=font("arialbd.ttf", 22), fill=INK)


def draw_path(frame, p):
    d = ImageDraw.Draw(frame)
    text_center(d, 58, "Ders Yolu artık öğrenme haritası", 36)
    d.line((480, 122, 480, 440), fill=CYAN, width=12)
    nodes = [
        (330, 130, "Sözcükte Anlam", GREEN, "✓"),
        (550, 190, "Cümlede Anlam", BLUE, "★"),
        (330, 255, "Bonus Sandık", ORANGE, "🎁"),
        (550, 320, "Fiilde Çatı", PURPLE, "🔒"),
        (330, 390, "Ada Finali", YELLOW, "🏆"),
    ]
    for i, (x, y, title, col, icon) in enumerate(nodes):
        draw_glass(frame, (x - 135, y - 34, x + 135, y + 56), 26)
        d.ellipse((x - 124, y - 18, x - 70, y + 36), fill=col)
        d.text((x - 97, y + 9), icon, font=font("seguiemj.ttf", 22), fill=WHITE, anchor="mm")
        d.text((x - 56, y - 6), title, font=font("arialbd.ttf", 18), fill=INK)
        d.text((x - 56, y + 20), "Konu adımı · XP ödülü", font=font("segoeui.ttf", 14), fill=SLATE)


def draw_quiz(frame, p):
    d = ImageDraw.Draw(frame)
    text_center(d, 58, "Okunaklı ve odaklı test ekranı", 36)
    draw_glass(frame, (130, 96, 830, 452), 34)
    pill(d, (168, 132, 430, 166), "8. sınıf · Türkçe · Zor", BLUE)
    d.text((168, 205), "Aşağıdaki cümlede anlatım bozukluğu hangi nedenle oluşmuştur?", font=font("arialbd.ttf", 31), fill=INK)
    options = [("A", "Özne eksikliğinden", False), ("B", "Yüklem eksikliğinden", False), ("C", "Anlamca çelişen sözlerden", True), ("D", "Noktalama yanlışından", False)]
    for i, (letter, label, correct) in enumerate(options):
        y = 278 + i * 42
        selected = correct and p > 0.55
        fill = (220, 252, 231) if selected else (255, 255, 255)
        outline = GREEN if selected else (226, 232, 240)
        d.rounded_rectangle((170, y, 790, y + 34), radius=17, fill=fill, outline=outline, width=2)
        d.ellipse((186, y + 6, 214, y + 34), fill=GREEN if selected else (239, 246, 255))
        d.text((200, y + 20), letter, font=font("arialbd.ttf", 14), fill=WHITE if selected else BLUE, anchor="mm")
        d.text((230, y + 8), label, font=font("segoeui.ttf", 17), fill=INK)


def draw_ai(frame, p):
    d = ImageDraw.Draw(frame)
    text_center(d, 62, "Yanlışını çöpe atmıyoruz", 38)
    paste_mascot(frame, 95, 150, 220)
    draw_glass(frame, (360, 120, 830, 245), 30)
    d.text((392, 150), "AI Koç", font=font("arialbd.ttf", 24), fill=PURPLE)
    d.text((392, 188), "Bu soruda çeldiriciye takıldın. Önce soru kökünü bul, sonra seçenekleri ele.", font=font("segoeui.ttf", 20), fill=INK)
    draw_glass(frame, (360, 285, 830, 410), 30)
    d.text((392, 315), "3 günlük tekrar planı", font=font("arialbd.ttf", 24), fill=BLUE)
    d.text((392, 353), "Bugün kısa anlatım, yarın benzer soru, üçüncü gün mini final.", font=font("segoeui.ttf", 20), fill=INK)


def draw_outro(frame, p):
    d = ImageDraw.Draw(frame)
    paste_mascot(frame, 360, 88, 240)
    text_center(d, 340, "KonuKazan", 56)
    text_center(d, 398, "Her gün küçük bir kazanım.", 34, BLUE)
    d.rounded_rectangle((330, 448, 630, 496), radius=24, fill=BLUE)
    d.text((480, 472), "Öğren, ilerle, kazan", font=font("arialbd.ttf", 22), fill=WHITE, anchor="mm")


SCENES = [
    (0, 3.2, draw_intro),
    (3.2, 7.0, draw_dashboard),
    (7.0, 11.0, draw_path),
    (11.0, 15.2, draw_quiz),
    (15.2, 18.5, draw_ai),
    (18.5, 21.0, draw_outro),
]


frames = []
for i in range(FRAME_COUNT):
    t = i / FPS
    frame = gradient_bg(t)
    for start, end, renderer in SCENES:
        if start <= t < end:
            local = (t - start) / (end - start)
            renderer(frame, local)
            break
    frames.append(frame.convert("P", palette=Image.Palette.ADAPTIVE, colors=128))

output = OUT_DIR / "konukazan-tanitim.gif"
frames[0].save(
    output,
    save_all=True,
    append_images=frames[1:],
    duration=int(1000 / FPS),
    loop=0,
    optimize=True,
)

print(output)
