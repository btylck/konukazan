from __future__ import annotations

import base64
from io import BytesIO
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont


ROOT = Path(__file__).resolve().parents[1]
PUBLIC = ROOT / "public"
SOURCE = PUBLIC / "brand" / "konukazan-source-icon.png"
PNG_DIR = PUBLIC / "icons" / "png"
SVG_DIR = PUBLIC / "icons" / "svg"


def ensure_dirs() -> None:
    for path in [
        PUBLIC / "brand",
        PUBLIC / "images",
        PNG_DIR / "app",
        PNG_DIR / "favicon",
        PNG_DIR / "pwa",
        PNG_DIR / "logo",
        SVG_DIR,
    ]:
        path.mkdir(parents=True, exist_ok=True)


def font(size: int, bold: bool = True) -> ImageFont.FreeTypeFont:
    for candidate in [
        Path("C:/Windows/Fonts/segoeuib.ttf" if bold else "C:/Windows/Fonts/segoeui.ttf"),
        Path("C:/Windows/Fonts/arialbd.ttf" if bold else "C:/Windows/Fonts/arial.ttf"),
    ]:
        if candidate.exists():
            return ImageFont.truetype(str(candidate), size=size)
    return ImageFont.load_default()


def load_source() -> Image.Image:
    if not SOURCE.exists():
        raise FileNotFoundError(f"Source icon not found: {SOURCE}")
    img = Image.open(SOURCE).convert("RGBA")
    side = min(img.size)
    left = (img.width - side) // 2
    top = (img.height - side) // 2
    return img.crop((left, top, left + side, top + side))


def resize_icon(source: Image.Image, size: int) -> Image.Image:
    return source.resize((size, size), Image.Resampling.LANCZOS)


def save_embedded_svg(source: Image.Image, path: Path, size: int = 1024) -> None:
    png = resize_icon(source, size)
    buffer = BytesIO()
    png.save(buffer, format="PNG")
    b64 = base64.b64encode(buffer.getvalue()).decode("ascii")
    svg = (
        f'<svg xmlns="http://www.w3.org/2000/svg" width="{size}" height="{size}" '
        f'viewBox="0 0 {size} {size}">'
        f'<image href="data:image/png;base64,{b64}" width="{size}" height="{size}" />'
        "</svg>"
    )
    path.write_text(svg, encoding="utf-8")


def save_logo(source: Image.Image, path: Path, *, dark: bool) -> None:
    w, h = 1120, 300
    img = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    icon = resize_icon(source, 220)
    img.alpha_composite(icon, (28, 40))
    draw = ImageDraw.Draw(img)
    title = (255, 255, 255) if dark else (15, 23, 42)
    subtitle = (196, 222, 255) if dark else (71, 85, 105)
    draw.text((298, 72), "KonuKazan", font=font(78, True), fill=title)
    draw.text((304, 166), "Konuları öğren, başarıyı kazan.", font=font(30, True), fill=subtitle)
    img.save(path)


def save_og(source: Image.Image) -> None:
    w, h = 1200, 630
    img = Image.new("RGB", (w, h), "#F8FBFF")
    draw = ImageDraw.Draw(img)
    for y in range(h):
        t = y / h
        r = round(236 + (246 - 236) * t)
        g = round(249 + (239 - 249) * t)
        b = round(255 + (255 - 255) * t)
        draw.line((0, y, w, y), fill=(r, g, b))
    icon = resize_icon(source, 310)
    img.paste(icon, (765, 140), icon)
    draw.text((80, 145), "KonuKazan", font=font(86, True), fill=(15, 23, 42))
    draw.text((86, 255), "Konuları öğren,\nbaşarıyı kazan.", font=font(48, True), fill=(30, 41, 59), spacing=8)
    draw.rounded_rectangle((86, 442, 612, 512), radius=28, fill=(37, 99, 235))
    draw.text((128, 459), "LGS için oyunlaştırılmış öğrenme", font=font(25, True), fill=(255, 255, 255))
    img.save(PUBLIC / "og-image.png", quality=94)


def main() -> None:
    ensure_dirs()
    source = load_source()

    for size in [32, 64, 128, 192, 256, 512, 1024]:
        resize_icon(source, size).save(PNG_DIR / "app" / f"main-icon-{size}.png")

    for size in [128, 192, 256, 512, 1024]:
        resize_icon(source, size).save(PUBLIC / "images" / f"konukazan-profile-{size}.png")
    resize_icon(source, 1024).save(PUBLIC / "images" / "konukazan-profile.png")

    for size in [16, 32, 48, 256]:
        icon = resize_icon(source, size)
        icon.save(PNG_DIR / "favicon" / f"favicon-{size}x{size}.png")
        icon.save(PUBLIC / f"favicon-{size}x{size}.png")

    resize_icon(source, 180).save(PNG_DIR / "favicon" / "apple-touch-icon-180x180.png")
    resize_icon(source, 180).save(PUBLIC / "apple-touch-icon.png")
    resize_icon(source, 192).save(PNG_DIR / "favicon" / "android-chrome-192x192.png")
    resize_icon(source, 192).save(PUBLIC / "android-chrome-192x192.png")
    resize_icon(source, 512).save(PNG_DIR / "favicon" / "android-chrome-512x512.png")
    resize_icon(source, 512).save(PUBLIC / "android-chrome-512x512.png")

    ico = resize_icon(source, 256)
    ico.save(PUBLIC / "favicon.ico", sizes=[(16, 16), (32, 32), (48, 48), (256, 256)])
    ico.save(PNG_DIR / "favicon" / "favicon.ico", sizes=[(16, 16), (32, 32), (48, 48), (256, 256)])

    resize_icon(source, 192).save(PNG_DIR / "pwa" / "pwa-192x192.png")
    resize_icon(source, 512).save(PNG_DIR / "pwa" / "pwa-512x512.png")
    resize_icon(source, 192).save(PNG_DIR / "pwa" / "pwa-192x192-maskable.png")
    resize_icon(source, 512).save(PNG_DIR / "pwa" / "pwa-512x512-maskable.png")

    save_embedded_svg(source, SVG_DIR / "konukazan-main-icon.svg", 1024)
    save_embedded_svg(source, SVG_DIR / "konukazan-favicon-simple.svg", 512)
    save_embedded_svg(source, PUBLIC / "favicon.svg", 512)
    save_logo(source, PNG_DIR / "logo" / "konukazan-logo-horizontal-light.png", dark=False)
    save_logo(source, PNG_DIR / "logo" / "konukazan-logo-horizontal-dark.png", dark=True)
    save_og(source)


if __name__ == "__main__":
    main()
