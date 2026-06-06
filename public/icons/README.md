# KonuKazan İkon Seti

Bu klasör KonuKazan'ın uygulama ikonu, favicon, PWA ve logo varyasyonlarını içerir.

## Ana Kullanım

- App icon: `public/icons/png/app/main-icon-512.png`
- Profil/avatar: `public/images/konukazan-profile.png`
- Favicon: `public/favicon.ico`, `public/favicon-32x32.png`
- PWA: `public/icons/png/pwa/pwa-512x512-maskable.png`
- Sosyal paylaşım: `public/og-image.png`

## Klasörler

```text
public/icons/
  svg/
    konukazan-main-icon.svg
    konukazan-favicon-simple.svg
  png/
    app/
    favicon/
    pwa/
    logo/
```

## Yeniden Üretim

```powershell
python scripts\generate_brand_assets.py
```

Bu komut tüm PNG/ICO/SVG marka dosyalarını aynı görsel sistemden yeniden üretir.
