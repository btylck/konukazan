# KonuKazan Marka Varlıkları - Uygulama Entegrasyonu

## 📋 İçindekiler
1. [Dosya Yapısı](#dosya-yapısı)
2. [Kullanım Yerleri](#kullanım-yerleri)
3. [React Komponentleri](#react-komponentleri)
4. [CSS Utilities](#css-utilities)
5. [Manifest & Meta Taglar](#manifest--meta-taglar)
6. [PWA Entegrasyonu](#pwa-entegrasyonu)
7. [Dark/Light Mode Desteği](#darklight-mode-desteği)

---

## Dosya Yapısı

```
public/
├── icons/
│   ├── svg/                              # SVG Master Kaynakları
│   │   ├── konukazan-main-icon.svg       # Ana uygulama ikonu (1024x1024 base)
│   │   ├── konukazan-favicon-simple.svg  # Favicon versiyonu (sadeleştirilmiş)
│   │   ├── konukazan-logo-horizontal-light.svg
│   │   └── konukazan-logo-horizontal-dark.svg
│   │
│   ├── png/
│   │   ├── app/                          # Uygulama İkonları
│   │   │   ├── main-icon-1024.png        # Master (web, print)
│   │   │   ├── main-icon-512.png         # Tablet, PWA
│   │   │   ├── main-icon-256.png         # Desktop
│   │   │   ├── main-icon-192.png         # PWA, Android
│   │   │   ├── main-icon-128.png         # Sidebar, komponent
│   │   │   ├── main-icon-64.png          # Avatar, thumbnail
│   │   │   └── main-icon-32.png          # Compact
│   │   │
│   │   ├── favicon/                      # Favicon Sistemi
│   │   │   ├── favicon.ico                # Browser tab (multi-res)
│   │   │   ├── favicon-16x16.png
│   │   │   ├── favicon-32x32.png
│   │   │   ├── favicon-48x48.png
│   │   │   ├── apple-touch-icon-180x180.png  # iOS
│   │   │   ├── android-chrome-192x192.png
│   │   │   └── android-chrome-512x512.png
│   │   │
│   │   ├── pwa/                          # PWA İkonları
│   │   │   ├── pwa-192x192.png
│   │   │   ├── pwa-192x192-maskable.png
│   │   │   ├── pwa-512x512.png
│   │   │   └── pwa-512x512-maskable.png
│   │   │
│   │   └── logo/                         # Logo Varyasyonları
│   │       ├── konukazan-logo-horizontal-light.png
│   │       └── konukazan-logo-horizontal-dark.png
│   │
│   ├── _colors.json                      # Renk Paleti (programlı erişim)
│   └── favicon.svg                       # Modern SVG fallback
│
├── site.webmanifest                      # PWA Manifest
└── BRAND_GUIDE.md                        # Bu rehber

src/
├── components/
│   ├── layout/
│   │   ├── AppLayout.jsx                 # Header (logo, favicon)
│   │   └── ScrollToTop.jsx
│   │
│   ├── ui/
│   │   ├── Logo.jsx                      # Logo bileşeni
│   │   ├── AppIcon.jsx                   # App icon (YENİ)
│   │   ├── BrandedCard.jsx               # Marka kartı
│   │   └── ProfilePhoto.jsx              # Profil fotoğrafı
│   │
│   └── common/
│       └── BrandAssets.jsx               # Merkezi marka varlıkları
│
├── styles/
│   ├── brand-colors.css                  # Renk değişkenleri
│   └── theme.css                         # Dark/Light mode
│
└── config/
    └── brand.js                          # Marka konfigürasyonu
```

---

## Kullanım Yerleri

### 1. 🎯 Header / Navigation
**Dosya:** [src/components/layout/AppLayout.jsx](../../src/components/layout/AppLayout.jsx)

```jsx
// Logo ikonu
<img src="/icons/png/app/main-icon-48.png" alt="KonuKazan" className="brand-icon" />

// Veya yatay logo
<img src="/icons/png/logo/konukazan-logo-horizontal-light.png" alt="KonuKazan" />
```

**CSS:**
```css
.brand-icon {
  width: 48px;
  height: 48px;
  border-radius: 12px;
  box-shadow: var(--glow-neon);
  transition: transform 0.2s ease;
}

.brand-icon:hover {
  transform: scale(1.05);
  box-shadow: 0 0 25px rgba(0, 212, 255, 0.6);
}
```

---

### 2. 👤 Profil Kartı / Avatar
**Dosya:** [src/components/ui/ProfilePhoto.jsx](../../src/components/ui/ProfilePhoto.jsx)

```jsx
// Profil avatarı (yuvarlak krop)
<div className="avatar">
  <img 
    src="/icons/png/app/main-icon-256.png" 
    alt="Profil" 
    className="avatar-image"
  />
</div>
```

**CSS:**
```css
.avatar {
  width: 128px;
  height: 128px;
  border-radius: 50%;
  overflow: hidden;
  border: 3px solid #0066FF;
  box-shadow: 0 0 20px rgba(0, 212, 255, 0.4);
}

.avatar-image {
  width: 100%;
  height: 100%;
  object-fit: cover;
}
```

---

### 3. 🎮 Sidebar Icon
**Boyut:** 32x32 veya 48x48

```jsx
<nav className="sidebar">
  <div className="sidebar-icon">
    <img src="/icons/png/app/main-icon-48.png" alt="KonuKazan" />
  </div>
</nav>
```

---

### 4. 📱 Mobil App Home Screen
**Otomatik:** PWA manifest aracılığıyla
- 192x192: Android home screen
- 180x180: iOS home screen
- 512x512: Splash screen

---

### 5. 🔖 Browser Tab (Favicon)
**Otomatik:** HTML meta tagları
```html
<link rel="icon" type="image/png" sizes="32x32" href="/icons/png/favicon/favicon-32x32.png" />
```

---

### 6. 🎴 Kart & Modal Başlıkları
**Dosya:** [src/components/ui/BrandedCard.jsx](../../src/components/ui/BrandedCard.jsx)

```jsx
<div className="branded-card">
  <div className="card-header">
    <img src="/icons/png/app/main-icon-64.png" alt="" className="card-icon" />
    <h2>Başlık</h2>
  </div>
  <div className="card-content">
    {/* İçerik */}
  </div>
</div>
```

---

### 7. 📊 Dashboard
**Dosya:** [src/pages/dashboard/KonuKazanDashboard.jsx](../../src/pages/dashboard/KonuKazanDashboard.jsx)

```jsx
<header className="dashboard-header">
  <img src="/icons/png/logo/konukazan-logo-horizontal-light.png" alt="KonuKazan" className="dashboard-logo" />
  <h1>Gösterim Paneli</h1>
</header>
```

---

### 8. 🔗 Social & Sharing
**Open Graph (Otomatik manifest'ten):**
- OG Image: `/icons/png/app/main-icon-512.png`
- Twitter: `/icons/png/app/main-icon-512.png`

---

## React Komponentleri

### AppIcon Component (YENİ)
Oluştur: [src/components/ui/AppIcon.jsx](../../src/components/ui/AppIcon.jsx)

```jsx
export function AppIcon({ size = 128, variant = 'default', showGlow = true }) {
  const sizes = {
    xs: '/icons/png/app/main-icon-32.png',
    sm: '/icons/png/app/main-icon-64.png',
    md: '/icons/png/app/main-icon-128.png',
    lg: '/icons/png/app/main-icon-256.png',
    xl: '/icons/png/app/main-icon-512.png'
  };

  return (
    <img 
      src={sizes[size]} 
      alt="KonuKazan" 
      className={`app-icon app-icon-${size} ${showGlow ? 'with-glow' : ''}`}
    />
  );
}
```

**Kullanım:**
```jsx
<AppIcon size="md" showGlow={true} />
<AppIcon size="lg" />
<AppIcon size="xl" variant="dark" />
```

---

### Logo Component (GÜNCELLENECEK)
Dosya: [src/components/ui/Logo.jsx](../../src/components/ui/Logo.jsx)

```jsx
export function Logo({ theme = 'light', horizontal = false }) {
  const logoSrc = horizontal 
    ? `/icons/png/logo/konukazan-logo-horizontal-${theme}.png`
    : `/icons/png/app/main-icon-192.png`;

  return (
    <img 
      src={logoSrc} 
      alt="KonuKazan" 
      className="brand-logo"
    />
  );
}
```

---

## CSS Utilities

### Renk Değişkenleri
Oluştur: [src/styles/brand-colors.css](../../src/styles/brand-colors.css)

```css
:root {
  /* Neon Sistem */
  --color-neon-blue: #0066FF;
  --color-cyan: #00D4FF;
  --color-violet: #8B5CF6;
  --color-magenta: #FF0099;
  
  /* Vurgu */
  --color-gold: #FFD700;
  --color-success: #FFD700;
  
  /* Neutral */
  --color-white: #FFFFFF;
  --color-dark-bg: #0F1419;
  --color-dark-text: #1A1F26;
  
  /* Gradientler */
  --gradient-neon: linear-gradient(45deg, #0066FF, #00D4FF, #8B5CF6);
  --gradient-glow: radial-gradient(circle, rgba(0, 212, 255, 0.3), rgba(139, 92, 246, 0));
  
  /* Glow Efektleri */
  --glow-neon: 0 0 20px rgba(0, 212, 255, 0.4);
  --glow-blue: 0 0 10px rgba(0, 102, 255, 0.2);
  --glow-violet: 0 0 15px rgba(139, 92, 246, 0.3);
  
  /* Tipografi */
  --font-primary: 'Inter', 'Manrope', 'Plus Jakarta Sans', sans-serif;
  --font-mono: 'Fira Code', monospace;
  
  /* Border Radius */
  --radius-app: 16px;
  --radius-card: 12px;
  --radius-button: 8px;
}

@media (prefers-color-scheme: dark) {
  :root {
    --bg-primary: var(--color-dark-bg);
    --bg-secondary: #1A1F26;
    --text-primary: var(--color-white);
    --text-secondary: #B0B0B0;
  }
}

@media (prefers-color-scheme: light) {
  :root {
    --bg-primary: var(--color-white);
    --bg-secondary: #F5F5F5;
    --text-primary: var(--color-dark-text);
    --text-secondary: #666666;
  }
}

/* Utility Classes */
.brand-gradient { background: var(--gradient-neon); }
.brand-glow { box-shadow: var(--glow-neon); }
.text-brand { color: var(--color-neon-blue); }
.with-glow { filter: drop-shadow(var(--glow-neon)); }
```

---

## Manifest & Meta Taglar

### site.webmanifest
Dosya: [public/site.webmanifest](../../public/site.webmanifest)

**Otomatik ayarlar:**
- ✓ PWA ikonları (192x192, 512x512)
- ✓ Maskable varyasyonları
- ✓ Theme color: #0066FF
- ✓ Background: #0F1419
- ✓ Shortcuts (Görevler, Konular)

---

### HTML Meta Tagları
Dosya: [index.html](../../index.html)

```html
<!-- Theme Color -->
<meta name="theme-color" content="#0066FF" />

<!-- Favicon Sistemи -->
<link rel="icon" type="image/png" sizes="32x32" href="/icons/png/favicon/favicon-32x32.png" />
<link rel="apple-touch-icon" sizes="180x180" href="/icons/png/favicon/apple-touch-icon-180x180.png" />

<!-- Open Graph -->
<meta property="og:image" content="/icons/png/app/main-icon-512.png" />

<!-- PWA Manifest -->
<link rel="manifest" href="/site.webmanifest" />
```

---

## PWA Entegrasyonu

### Aktivasyon Checklist

- [x] Manifest tanımlandı
- [x] Service Worker ready (check [src/main.jsx](../../src/main.jsx))
- [x] Icons (PWA format)
- [x] Maskable icons
- [x] Theme color
- [x] HTTPS (production'da)

### PWA Icon Masking
Modern Android, maskable ikonlar desteği sağlar. Kare alanın içinde merkeze yerleştirmek yeterli.

Genellikle dosyamız zaten merkez ağırlıklı olduğu için otomatik uyumlu olacak.

---

## Dark/Light Mode Desteği

### CSS Media Query
```css
/* Light Mode (varsayılan) */
:root {
  --bg: #FFFFFF;
  --text: #1A1F26;
}

/* Dark Mode */
@media (prefers-color-scheme: dark) {
  :root {
    --bg: #0F1419;
    --text: #FFFFFF;
  }
}
```

### React Hook (Opsiyonel)
```jsx
const [theme, setTheme] = useState(() => {
  if (typeof window !== 'undefined' && window.matchMedia) {
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
  return 'light';
});
```

---

## Dosya İçeriği Referansı

### Renk Paleti
Programlı erişim: [public/icons/_colors.json](../../public/icons/_colors.json)

```javascript
// Node.js / Frontend JS
import colors from '/icons/_colors.json';

const neonBlue = colors.primary['neon-blue']; // #0066FF
const gradientNeon = colors.gradients['neon-main'].css;
```

---

## Marka Kuralları ✨

### Doğru Kullanım ✓
- Icon kare formatta tutul
- Glow efekti masaüstü ve mobile uygulamada
- Logo yatay formatta header'da
- Dark/light mode CSS'de otomatik geçiş
- Favicon favicon/ klasöründen 32x32

### Yanlış Kullanım ✗
- Ikon esnetilmesi (aspect ratio bozulması)
- Favicon'ın büyütülmesi
- Renk paleti dışı renkler
- Tipografi: system font (her zaman Brand fontları kullan)
- Logo orijinal boyutunun %50'sinden küçük

---

## Sorular & Sorun Giderme

**Q: Favicon chrome'da güncellenmedi?**
A: Cache temizle → Ctrl+Shift+Delete → Cookies ve cached images. Veya incognito modda test et.

**Q: PWA icon görmüyorum?**
A: Manifest valid mi? Chrome DevTools → Application → Manifest tab'ında kontrol et.

**Q: Dark mode renkler yanlış?**
A: CSS variables `prefers-color-scheme` media query'si ile tanımlanmış mı? Kontrol et.

**Q: Mobil'de logo kesiliyor?**
A: Responsive image kullan: `<img srcset="..." sizes="..." />`

---

**Versiyon:** 1.0 | **Güncelleme:** 31 Mayıs 2026
