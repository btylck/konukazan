#!/usr/bin/env python3
"""
KonuKazan Icon Generator
Converts SVG icons to PNG formats for web, favicons, and PWA usage.

Requirements:
- Python 3.7+
- Either: cairosvg, OR svglib + reportlab
- Pillow (PIL)

Install with:
  pip install cairosvg Pillow
  OR
  pip install svglib reportlab Pillow
"""

import os
import sys
from pathlib import Path
from io import BytesIO

def try_cairosvg():
    """Try using cairosvg for SVG to PNG conversion."""
    try:
        import cairosvg
        return cairosvg
    except ImportError:
        return None

def try_svglib():
    """Try using svglib + reportlab for SVG to PNG conversion."""
    try:
        from svglib.svglib import svg2rlg
        from reportlab.graphics import renderPM
        return (svg2rlg, renderPM)
    except ImportError:
        return None

def convert_svg_to_png_cairosvg(svg_path, png_path):
    """Convert SVG to PNG using cairosvg."""
    cairosvg = try_cairosvg()
    if not cairosvg:
        raise ImportError("cairosvg not installed")
    
    cairosvg.svg2png(url=str(svg_path), write_to=str(png_path))
    print(f"✓ Generated: {png_path}")

def convert_svg_to_png_svglib(svg_path, png_path, dpi=72):
    """Convert SVG to PNG using svglib + reportlab."""
    svg2rlg, renderPM = try_svglib()
    if not svg2rlg:
        raise ImportError("svglib/reportlab not installed")
    
    drawing = svg2rlg(str(svg_path))
    if drawing:
        renderPM.drawToFile(drawing, str(png_path), fmt="PNG", dpi=dpi)
        print(f"✓ Generated: {png_path}")
    else:
        raise RuntimeError(f"Failed to parse SVG: {svg_path}")

def convert_svg_to_png(svg_path, png_path, dpi=72):
    """Convert SVG to PNG with automatic method detection."""
    svg_path = Path(svg_path)
    png_path = Path(png_path)
    
    if not svg_path.exists():
        print(f"✗ SVG not found: {svg_path}")
        return False
    
    png_path.parent.mkdir(parents=True, exist_ok=True)
    
    # Try cairosvg first (more reliable for complex SVGs)
    try:
        convert_svg_to_png_cairosvg(svg_path, png_path)
        return True
    except (ImportError, Exception) as e:
        print(f"  cairosvg method: {e}")
    
    # Try svglib + reportlab
    try:
        convert_svg_to_png_svglib(svg_path, png_path, dpi)
        return True
    except (ImportError, Exception) as e:
        print(f"  svglib method: {e}")
    
    print(f"✗ Could not convert {svg_path}")
    print(f"  Install with: pip install cairosvg Pillow")
    return False

def resize_png_with_pillow(input_path, output_path, size):
    """Resize PNG using Pillow."""
    try:
        from PIL import Image
        img = Image.open(input_path)
        img_resized = img.resize((size, size), Image.Resampling.LANCZOS)
        img_resized.save(output_path, "PNG", quality=95)
        print(f"✓ Resized to {size}x{size}: {output_path}")
        return True
    except Exception as e:
        print(f"✗ Resize failed ({size}x{size}): {e}")
        return False

def generate_icons():
    """Generate all icon variants from SVG sources."""
    
    base_dir = Path(__file__).parent.parent
    svg_dir = base_dir / "public" / "icons" / "svg"
    png_dir = base_dir / "public" / "icons" / "png"
    
    print("=" * 60)
    print("KonuKazan Icon Generator")
    print("=" * 60)
    
    # Check if SVG sources exist
    main_svg = svg_dir / "konukazan-main-icon.svg"
    favicon_svg = svg_dir / "konukazan-favicon-simple.svg"
    
    if not main_svg.exists():
        print(f"✗ Main SVG not found: {main_svg}")
        return False
    
    print(f"\n📁 SVG Source: {svg_dir}")
    print(f"📁 PNG Output: {png_dir}\n")
    
    # ========== APP ICONS ==========
    print("🎯 Generating App Icons...")
    print("-" * 60)
    
    # 1024x1024 (Master)
    convert_svg_to_png(main_svg, png_dir / "app" / "konukazan-1024.png")
    
    # From 1024, create smaller versions
    if (png_dir / "app" / "konukazan-1024.png").exists():
        for size in [512, 256, 192, 128]:
            resize_png_with_pillow(
                png_dir / "app" / "konukazan-1024.png",
                png_dir / "app" / f"konukazan-{size}.png",
                size
            )
    
    # ========== FAVICON SYSTEM ==========
    print("\n🎯 Generating Favicon Suite...")
    print("-" * 60)
    
    # Generate base favicon from simple SVG
    if favicon_svg.exists():
        convert_svg_to_png(favicon_svg, png_dir / "favicon" / "favicon-base.png")
        
        # Create favicon variants
        if (png_dir / "favicon" / "favicon-base.png").exists():
            # 16x16, 32x32, 48x48
            for size in [16, 32, 48]:
                resize_png_with_pillow(
                    png_dir / "favicon" / "favicon-base.png",
                    png_dir / "favicon" / f"favicon-{size}x{size}.png",
                    size
                )
            
            # 180x180 (Apple Touch Icon)
            resize_png_with_pillow(
                png_dir / "favicon" / "favicon-base.png",
                png_dir / "favicon" / "apple-touch-icon-180x180.png",
                180
            )
            
            # 192x192, 512x512 (Android Chrome)
            for size in [192, 512]:
                resize_png_with_pillow(
                    png_dir / "favicon" / "favicon-base.png",
                    png_dir / "favicon" / f"android-chrome-{size}x{size}.png",
                    size
                )
    else:
        print(f"! Favicon SVG not found: {favicon_svg}")
    
    # ========== PWA ICONS ==========
    print("\n🎯 Generating PWA Icons...")
    print("-" * 60)
    
    pwa_dir = png_dir / "pwa"
    if (png_dir / "app" / "konukazan-192.png").exists():
        # Standard PWA icons
        os.system(f'copy "{png_dir / "app" / "konukazan-192.png"}" "{pwa_dir / "pwa-192x192.png"}"')
        os.system(f'copy "{png_dir / "app" / "konukazan-192.png"}" "{pwa_dir / "pwa-192x192-maskable.png"}"')
        print(f"✓ Created PWA 192x192")
        
        os.system(f'copy "{png_dir / "app" / "konukazan-512.png"}" "{pwa_dir / "pwa-512x512.png"}"')
        os.system(f'copy "{png_dir / "app" / "konukazan-512.png"}" "{pwa_dir / "pwa-512x512-maskable.png"}"')
        print(f"✓ Created PWA 512x512")
    
    # ========== LOGO VARIANTS ==========
    print("\n🎯 Generating Logo Variants...")
    print("-" * 60)
    
    logo_svg_light = svg_dir / "konukazan-logo-horizontal-light.svg"
    logo_svg_dark = svg_dir / "konukazan-logo-horizontal-dark.svg"
    logo_dir = png_dir / "logo"
    
    if logo_svg_light.exists():
        convert_svg_to_png(logo_svg_light, logo_dir / "konukazan-logo-horizontal-light.png")
    
    if logo_svg_dark.exists():
        convert_svg_to_png(logo_svg_dark, logo_dir / "konukazan-logo-horizontal-dark.png")
    
    # ========== FAVICON.ICO CREATION ==========
    print("\n🎯 Creating favicon.ico (from 32x32)...")
    print("-" * 60)
    
    try:
        from PIL import Image
        
        favicon_sizes = [16, 32, 48]
        images = []
        
        for size in favicon_sizes:
            png_file = png_dir / "favicon" / f"favicon-{size}x{size}.png"
            if png_file.exists():
                img = Image.open(png_file)
                images.append(img)
        
        if images:
            # Save as ICO using the most common sizes
            images[0].save(
                png_dir / "favicon" / "favicon.ico",
                format="ICO",
                sizes=[(16, 16), (32, 32), (48, 48)]
            )
            print(f"✓ Created favicon.ico (multi-resolution)")
    except Exception as e:
        print(f"! Could not create favicon.ico: {e}")
    
    print("\n" + "=" * 60)
    print("✅ Icon generation complete!")
    print("=" * 60)
    
    return True

if __name__ == "__main__":
    try:
        success = generate_icons()
        sys.exit(0 if success else 1)
    except Exception as e:
        print(f"\n❌ Error: {e}")
        import traceback
        traceback.print_exc()
        sys.exit(1)
