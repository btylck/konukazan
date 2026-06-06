# KonuKazan Marka Rehberi

KonuKazan ikon sistemi eğitim, başarı ve dijital ilerleme hissini tek bir app icon dili altında toplar. Ana semboller:

- Mezuniyet kepi: eğitim ve LGS hazırlığı.
- Altın tik: başarı, tamamlanma ve kazanım.
- Halka/orbit: sistemli ilerleme ve modern teknoloji.
- Mavi, cyan, mor, magenta geçişi: KonuKazan'ın enerjik ama premium ürün dili.

## Renk Paleti

| Rol | Renk |
| --- | --- |
| Ana mavi | `#0066FF` |
| Cyan | `#00D4FF` |
| Mor | `#8B5CF6` |
| Magenta | `#FF0099` |
| Başarı altını | `#FFD340` |
| Koyu lacivert | `#050C23` |
| Soft arka plan | `#F8FBFF` |

## Üretilen Ana Dosyalar

### Uygulama / Profil İkonu

- `public/images/konukazan-profile.png`
- `public/images/konukazan-profile-1024.png`
- `public/images/konukazan-profile-512.png`
- `public/images/konukazan-profile-256.png`
- `public/images/konukazan-profile-192.png`
- `public/images/konukazan-profile-128.png`

Bu dosyalar profil fotoğrafı, sidebar marka alanı, header avatarı ve marka karakteri için kullanılabilir.

### App Icon

- `public/icons/png/app/main-icon-1024.png`
- `public/icons/png/app/main-icon-512.png`
- `public/icons/png/app/main-icon-256.png`
- `public/icons/png/app/main-icon-192.png`
- `public/icons/png/app/main-icon-128.png`
- `public/icons/png/app/main-icon-64.png`
- `public/icons/png/app/main-icon-32.png`

### Favicon

- `public/favicon.ico`
- `public/favicon.svg`
- `public/favicon-16x16.png`
- `public/favicon-32x32.png`
- `public/favicon-48x48.png`
- `public/apple-touch-icon.png`
- `public/android-chrome-192x192.png`
- `public/android-chrome-512x512.png`

Küçük boyutlarda detay azaltıldı; kep + halka + tik ana dili korunur.

### PWA İkonları

- `public/icons/png/pwa/pwa-192x192.png`
- `public/icons/png/pwa/pwa-512x512.png`
- `public/icons/png/pwa/pwa-192x192-maskable.png`
- `public/icons/png/pwa/pwa-512x512-maskable.png`

Manifest: `public/site.webmanifest`

### Logo Varyasyonları

- `public/icons/png/logo/konukazan-logo-horizontal-light.png`
- `public/icons/png/logo/konukazan-logo-horizontal-dark.png`
- `public/icons/svg/konukazan-main-icon.svg`
- `public/icons/svg/konukazan-favicon-simple.svg`

## Sosyal Paylaşım

Open Graph ve Twitter görseli:

- `public/og-image.png`

Bu görsel `index.html` içinde `og:image` ve `twitter:image` olarak bağlıdır.

## Kullanım Kuralları

- İkonu açık ve koyu arka planda çevresinde yeterli boşlukla kullan.
- Favicon veya 32px altı kullanımda sade favicon sürümünü tercih et.
- Profil ve maskot alanlarında `brandConfig.profileImage` kullanılmalı.
- SEO, PWA ve sosyal paylaşım görselleri için merkezi yollar `src/config/brand.js` ve `src/config/brand-config.js` altında tutulur.

## Yeniden Üretim

Tüm raster ikonlar ve SVG kaynakları şu komutla yeniden üretilebilir:

```powershell
python scripts\generate_brand_assets.py
```

Bu komut profil görselini, faviconları, PWA ikonlarını, logo PNG'lerini ve sosyal paylaşım görselini aynı marka sisteminden üretir.
