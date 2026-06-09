# KonuKazan Marka Entegrasyonu

Bu projede marka gorseli tek kaynaktan yonetilir. Kaynak dosya:

```text
public/brand/konukazan-brand-source.png
```

## Kullanilan Alanlar

- Browser tab favicon: `index.html` icindeki `/favicon.ico?v=6`
- PNG faviconlar: `/brand/favicon-16x16.png`, `/brand/favicon-32x32.png`, `/brand/favicon-48x48.png`, `/brand/favicon-64x64.png`
- Apple touch icon: `/brand/apple-touch-icon.png`
- PWA manifest: `/site.webmanifest?v=6`
- Android/PWA iconlari: `/brand/konukazan-icon-192.png`, `/brand/konukazan-icon-512.png`
- OG/Twitter image: `/brand/konukazan-icon.png?v=6`
- Header logo: `src/components/ui/Logo.jsx`
- Merkezi config: `src/config/brand.js`

## React Kullanimi

```jsx
import { brandConfig } from "../config/brand";

<img src={brandConfig.brandImage} alt="KonuKazan marka gorseli" />
```

Header ve public sayfalarda dogrudan `Logo` bileseni kullanilir:

```jsx
import { Logo } from "../components/ui/Logo";

<Logo />
```

## Manifest

`public/site.webmanifest` icinde ayni marka gorselinden uretilen iconlar kullanilir:

- 64x64
- 128x128
- 192x192
- 256x256
- 512x512
- 192x192 maskable
- 512x512 maskable

## Degistirme Kurali

Yeni logo cizilmez, alternatif ikon uretilmez, renk veya kompozisyon degistirilmez. Farkli boyutlar sadece bu ana gorselden oran korunarak uretilir.
