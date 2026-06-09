# KonuKazan Marka Rehberi

KonuKazan icin tek resmi marka gorseli `public/brand/konukazan-brand-source.png` dosyasidir. Yeni logo, yeni ikon veya farkli bir varyasyon tasarlanmaz. Tum favicon, PWA, Android, iOS, sosyal paylasim ve uygulama ici marka alanlari bu gorselin ayni kompozisyonundan uretilir.

## Ana Kaynak

- `public/brand/konukazan-brand-source.png`

Bu dosya marka icin tek dogru kaynaktir. Renk, karakter, yuz, isik, arka plan ve kompozisyon degistirilmez.

## Uretilen Dosyalar

### Browser ve favicon

- `public/favicon.ico`
- `public/favicon.svg`
- `public/favicon-16x16.png`
- `public/favicon-32x32.png`
- `public/favicon-48x48.png`
- `public/favicon-64x64.png`
- `public/favicon-256x256.png`

### Apple ve Android

- `public/apple-touch-icon.png`
- `public/android-chrome-192x192.png`
- `public/android-chrome-512x512.png`
- `public/brand/apple-touch-icon.png`
- `public/brand/konukazan-icon-192.png`
- `public/brand/konukazan-icon-512.png`

### PWA ve manifest

- `public/site.webmanifest`
- `public/icons/png/pwa/pwa-192x192.png`
- `public/icons/png/pwa/pwa-512x512.png`
- `public/icons/png/pwa/pwa-192x192-maskable.png`
- `public/icons/png/pwa/pwa-512x512-maskable.png`

### Uygulama ici marka alanlari

- `public/brand/konukazan-icon.png`
- `public/brand/konukazan-icon-16.png`
- `public/brand/konukazan-icon-32.png`
- `public/brand/konukazan-icon-48.png`
- `public/brand/konukazan-icon-64.png`
- `public/brand/konukazan-icon-128.png`
- `public/brand/konukazan-icon-180.png`
- `public/brand/konukazan-icon-192.png`
- `public/brand/konukazan-icon-256.png`
- `public/brand/konukazan-icon-512.png`
- `public/brand/konukazan-icon-1024.png`
- `public/og-image.png`

## Kod Baglantilari

- `src/config/brand.js` icinde `BRAND_ICON` degeri `/brand/konukazan-icon.png`.
- `src/components/ui/Logo.jsx` header ve public sayfa logo alaninda ayni brand image dosyasini kullanir.
- `index.html` favicon, Apple touch icon, manifest, OG ve Twitter image linklerini bu sete baglar.
- `public/site.webmanifest` PWA icon alanlarini bu sete baglar.

## Kural

Bu gorsel yeniden tasarlanmaz. Gerekirse sadece platform maskeleri icin oran korunarak guvenli bosluk kullanilir; gorselin kendisi degistirilmez.
