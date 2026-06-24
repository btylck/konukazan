from __future__ import annotations

import base64
from io import BytesIO
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter, ImageFont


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


def gradient(size: int, stops: list[tuple[float, tuple[int, int, int]]]) -> Image.Image:
    img = Image.new("RGBA", (size, size))
    px = img.load()
    for y in range(size):
        for x in range(size):
            t = (x * 0.58 + y * 0.42) / max(1, size - 1)
            left = stops[0]
            right = stops[-1]
            for index in range(len(stops) - 1):
                if stops[index][0] <= t <= stops[index + 1][0]:
                    left, right = stops[index], stops[index + 1]
                    break
            span = max(0.001, right[0] - left[0])
            local = max(0, min(1, (t - left[0]) / span))
            color = tuple(round(left[1][channel] + (right[1][channel] - left[1][channel]) * local) for channel in range(3))
            px[x, y] = (*color, 255)
    return img


def draw_soft_line(layer: Image.Image, points: list[tuple[int, int]], *, width: int, fill: tuple[int, int, int, int], glow: tuple[int, int, int, int] | None = None) -> None:
    if glow:
        glow_layer = Image.new("RGBA", layer.size, (0, 0, 0, 0))
        gd = ImageDraw.Draw(glow_layer)
        gd.line(points, fill=glow, width=width + 22, joint="curve")
        glow_layer = glow_layer.filter(ImageFilter.GaussianBlur(8))
        layer.alpha_composite(glow_layer)
    draw = ImageDraw.Draw(layer)
    draw.line(points, fill=fill, width=width, joint="curve")


def make_native_icon(size: int = 1024) -> Image.Image:
    scale = size / 1024
    def s(value: int) -> int:
        return round(value * scale)

    img = gradient(size, [
        (0.00, (9, 28, 86)),
        (0.42, (16, 95, 206)),
        (0.72, (73, 72, 220)),
        (1.00, (118, 60, 205)),
    ])

    vignette = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    vd = ImageDraw.Draw(vignette)
    vd.ellipse((s(-200), s(-150), s(750), s(620)), fill=(46, 212, 244, 58))
    vd.ellipse((s(385), s(400), s(1210), s(1170)), fill=(168, 85, 247, 68))
    vignette = vignette.filter(ImageFilter.GaussianBlur(s(48)))
    img.alpha_composite(vignette)

    layer = Image.new("RGBA", (size, size), (0, 0, 0, 0))

    # Circular progress mark, enlarged for 48px readability.
    arc_box = (s(235), s(300), s(810), s(875))
    arc_glow = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    gd = ImageDraw.Draw(arc_glow)
    gd.arc(arc_box, start=118, end=382, fill=(50, 219, 255, 98), width=s(80))
    gd.arc(arc_box, start=312, end=402, fill=(235, 82, 255, 112), width=s(84))
    arc_glow = arc_glow.filter(ImageFilter.GaussianBlur(s(8)))
    layer.alpha_composite(arc_glow)
    d = ImageDraw.Draw(layer)
    d.arc(arc_box, start=118, end=382, fill=(111, 231, 255, 235), width=s(52))
    d.arc(arc_box, start=312, end=402, fill=(236, 104, 255, 238), width=s(58))
    d.polygon([(s(815), s(542)), (s(940), s(636)), (s(802), s(693))], fill=(244, 95, 255, 240))
    d.polygon([(s(824), s(568)), (s(898), s(630)), (s(813), s(662))], fill=(255, 183, 255, 120))

    # Check mark.
    draw_soft_line(
        layer,
        [(s(350), s(610)), (s(500), s(755)), (s(742), s(478))],
        width=s(86),
        fill=(255, 255, 255, 246),
        glow=(70, 222, 255, 70),
    )
    draw_soft_line(
        layer,
        [(s(355), s(604)), (s(501), s(745)), (s(735), s(485))],
        width=s(44),
        fill=(226, 245, 255, 255),
    )

    # Graduation cap and tassel.
    cap_shadow = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    sd = ImageDraw.Draw(cap_shadow)
    cap_points = [(s(145), s(295)), (s(515), s(150)), (s(890), s(292)), (s(516), s(445))]
    sd.polygon(cap_points, fill=(0, 0, 0, 120))
    cap_shadow = cap_shadow.filter(ImageFilter.GaussianBlur(s(10)))
    layer.alpha_composite(cap_shadow)
    d = ImageDraw.Draw(layer)
    d.polygon(cap_points, fill=(79, 226, 255, 238))
    d.polygon([(s(515), s(150)), (s(890), s(292)), (s(516), s(445)), (s(515), s(310))], fill=(113, 74, 229, 235))
    d.line([(s(175), s(298)), (s(515), s(170)), (s(860), s(298))], fill=(214, 251, 255, 190), width=s(11))
    d.rounded_rectangle((s(352), s(395), s(682), s(523)), radius=s(52), fill=(35, 50, 144, 245))
    d.rectangle((s(352), s(415), s(682), s(472)), fill=(28, 87, 196, 230))
    d.line([(s(640), s(285)), (s(805), s(338)), (s(805), s(496))], fill=(223, 241, 255, 230), width=s(25))
    d.ellipse((s(610), s(255), s(682), s(327)), fill=(230, 250, 255, 250))
    d.ellipse((s(771), s(470), s(839), s(538)), fill=(112, 231, 255, 250))
    d.rounded_rectangle((s(780), s(523), s(832), s(680)), radius=s(18), fill=(83, 222, 255, 235))
    d.polygon([(s(806), s(632)), (s(755), s(746)), (s(858), s(746))], fill=(78, 214, 255, 235))

    # Fine highlight for a native, not photo-like finish.
    shine = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    shd = ImageDraw.Draw(shine)
    shd.rectangle((0, 0, size, s(122)), fill=(255, 255, 255, 24))
    shd.rectangle((0, s(122), size, s(250)), fill=(255, 255, 255, 10))
    img.alpha_composite(shine)
    img.alpha_composite(layer)
    return img


def load_source() -> Image.Image:
    if SOURCE.exists():
        return Image.open(SOURCE).convert("RGBA").resize((1024, 1024), Image.Resampling.LANCZOS)
    return make_native_icon(1024)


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
    title = (247, 244, 238) if dark else (21, 21, 21)
    subtitle = (216, 210, 200) if dark else (93, 89, 83)
    draw.text((298, 72), "KonuKazan", font=font(78, True), fill=title)
    draw.text((304, 166), "Konuları öğren, başarıyı kazan.", font=font(30, True), fill=subtitle)
    img.save(path)


def save_og(source: Image.Image) -> None:
    w, h = 1200, 630
    img = Image.new("RGB", (w, h), "#F7F4EE")
    draw = ImageDraw.Draw(img)
    for y in range(h):
        t = y / h
        r = round(247 + (251 - 247) * t)
        g = round(244 + (250 - 244) * t)
        b = round(238 + (246 - 238) * t)
        draw.line((0, y, w, y), fill=(r, g, b))
    for x in range(0, w, 18):
        draw.line((x, 0, x + 180, h), fill=(232, 226, 216), width=1)
    icon = resize_icon(source, 310)
    img.paste(icon, (765, 140), icon)
    draw.text((80, 145), "KonuKazan", font=font(86, True), fill=(15, 23, 42))
    draw.text((86, 255), "Konuları öğren,\nbaşarıyı kazan.", font=font(48, True), fill=(30, 41, 59), spacing=8)
    draw.rounded_rectangle((86, 442, 612, 512), radius=28, fill=(21, 21, 21))
    draw.text((128, 459), "LGS için oyunlaştırılmış öğrenme", font=font(25, True), fill=(255, 255, 255))
    img.save(PUBLIC / "og-image.png", quality=94)


def main() -> None:
    ensure_dirs()
    source = load_source()
    source.save(SOURCE)
    source.save(PUBLIC / "brand" / "konukazan-icon.png")

    for size in [32, 64, 128, 192, 256, 512, 1024]:
        icon = resize_icon(source, size)
        icon.save(PNG_DIR / "app" / f"main-icon-{size}.png")
        icon.save(PUBLIC / "brand" / f"konukazan-icon-{size}.png")

    for size in [128, 192, 256, 512, 1024]:
        resize_icon(source, size).save(PUBLIC / "images" / f"konukazan-profile-{size}.png")
    resize_icon(source, 1024).save(PUBLIC / "images" / "konukazan-profile.png")

    for size in [16, 32, 48, 256]:
        icon = resize_icon(source, size)
        icon.save(PNG_DIR / "favicon" / f"favicon-{size}x{size}.png")
        icon.save(PUBLIC / f"favicon-{size}x{size}.png")
        if size in [16, 32]:
            icon.save(PUBLIC / "brand" / f"favicon-{size}x{size}.png")

    resize_icon(source, 180).save(PNG_DIR / "favicon" / "apple-touch-icon-180x180.png")
    resize_icon(source, 180).save(PUBLIC / "apple-touch-icon.png")
    resize_icon(source, 180).save(PUBLIC / "brand" / "apple-touch-icon.png")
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
