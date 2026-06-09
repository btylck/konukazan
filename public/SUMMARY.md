# KonuKazan Marka Gorseli Ozeti

KonuKazan marka sistemi artik tek gorsel uzerinden calisir:

```text
public/brand/konukazan-brand-source.png
```

Bu gorselden uretilen dosyalar:

- favicon.ico
- 16x16, 32x32, 48x48, 64x64 favicon PNG dosyalari
- 180x180 Apple touch icon
- 192x192 ve 512x512 Android/PWA iconlari
- 1024x1024 OG/Twitter image
- Header ve uygulama ici marka gorseli

Kod baglantilari:

- `index.html`
- `public/site.webmanifest`
- `src/config/brand.js`
- `src/config/brand-config.js`
- `src/components/ui/Logo.jsx`
- `src/index.css`

Test durumu:

- Lint basarili.
- Production build basarili.
- Yerel icon boyut kontrolleri basarili.
- Kullanici tarafindan mobil ana ekrana ekleme testi basarili olarak bildirildi.

Kural:

Yeni ikon tasarlanmaz. Bu gorselin aynisi marka kaynagi olarak kullanilir.
