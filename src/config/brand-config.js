export const BRAND = {
  name: "KonuKazan",
  domain: "KonuKazan.com",
  tagline: "Konuları öğren, başarıyı kazan.",
  description:
    "KonuKazan ile ders çalışmayı oyunlaştır. Görevleri tamamla, ilerlemeni takip et, konuları daha iyi öğren ve başarıya ulaş.",
  colors: {
    primary: {
      blue: "#0066FF",
      cyan: "#00D4FF",
      violet: "#8B5CF6",
      magenta: "#FF0099",
    },
    accent: {
      gold: "#FFD340",
      orange: "#FF9120",
      success: "#22C55E",
      error: "#F43F5E",
    },
    neutral: {
      white: "#FFFFFF",
      ink: "#0F172A",
      navy: "#050C23",
      slate: "#475569",
      soft: "#F8FBFF",
    },
  },
  gradients: {
    neonMain: "linear-gradient(135deg, #0066FF 0%, #00D4FF 42%, #8B5CF6 72%, #FF0099 100%)",
    neonReverse: "linear-gradient(135deg, #FF0099 0%, #8B5CF6 34%, #00D4FF 70%, #0066FF 100%)",
    glowRadial: "radial-gradient(circle, rgba(0, 212, 255, 0.34), rgba(139, 92, 246, 0))",
  },
  glows: {
    blue: "0 0 18px rgba(0, 102, 255, 0.28)",
    neon: "0 0 26px rgba(0, 212, 255, 0.42)",
    neonHeavy: "0 0 38px rgba(139, 92, 246, 0.5)",
    gold: "0 0 20px rgba(255, 211, 64, 0.42)",
  },
  icons: {
    app: {
      "1024": "/brand/konukazan-icon-1024.png",
      "512": "/brand/konukazan-icon-512.png",
      "256": "/brand/konukazan-icon-256.png",
      "192": "/brand/konukazan-icon-192.png",
      "128": "/brand/konukazan-icon-128.png",
      "64": "/brand/konukazan-icon-64.png",
      "32": "/brand/favicon-32x32.png",
    },
    favicon: {
      ico: "/favicon.ico",
      "16": "/brand/favicon-16x16.png",
      "32": "/brand/favicon-32x32.png",
      "48": "/brand/konukazan-icon-64.png",
      appleTouchIcon: "/brand/apple-touch-icon.png",
      androidChrome192: "/brand/konukazan-icon-192.png",
      androidChrome512: "/brand/konukazan-icon-512.png",
    },
    pwa: {
      "192": "/brand/konukazan-icon-192.png",
      "192maskable": "/brand/konukazan-icon-192.png",
      "512": "/brand/konukazan-icon-512.png",
      "512maskable": "/brand/konukazan-icon-512.png",
    },
    logo: {
      horizontalLight: "/brand/konukazan-icon.png",
      horizontalDark: "/brand/konukazan-icon.png",
    },
    svg: {
      mainIcon: "/brand/konukazan-icon.png",
      faviconSimple: "/brand/favicon-32x32.png",
    },
    social: {
      ogImage: "/brand/konukazan-icon.png",
    },
  },
  typography: {
    fontFamily:
      "'Inter', 'Manrope', 'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
  },
  darkMode: {
    bgPrimary: "#050C23",
    bgSecondary: "#0F172A",
    textPrimary: "#F8FAFC",
    textSecondary: "#CBD5E1",
    border: "rgba(255, 255, 255, 0.12)",
  },
  lightMode: {
    bgPrimary: "#F8FBFF",
    bgSecondary: "#FFFFFF",
    textPrimary: "#0F172A",
    textSecondary: "#475569",
    border: "rgba(15, 23, 42, 0.10)",
  },
};

export function getThemeColor(theme = "light", level = "primary") {
  const themeConfig = theme === "dark" ? BRAND.darkMode : BRAND.lightMode;
  const key = `bg${level.charAt(0).toUpperCase()}${level.slice(1)}`;
  return themeConfig[key] || themeConfig.bgPrimary;
}

export function getIconSize(size = "md") {
  const sizes = {
    xs: BRAND.icons.app["32"],
    sm: BRAND.icons.app["64"],
    md: BRAND.icons.app["128"],
    lg: BRAND.icons.app["256"],
    xl: BRAND.icons.app["512"],
  };
  return sizes[size] || sizes.md;
}

export function getGradient(type = "main") {
  const gradients = {
    main: BRAND.gradients.neonMain,
    reverse: BRAND.gradients.neonReverse,
    radial: BRAND.gradients.glowRadial,
  };
  return gradients[type] || gradients.main;
}

export function getGlowEffect(intensity = "normal") {
  const glows = {
    light: BRAND.glows.blue,
    normal: BRAND.glows.neon,
    heavy: BRAND.glows.neonHeavy,
  };
  return glows[intensity] || glows.normal;
}

export function hexToRgb(hex) {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  return result
    ? {
        r: parseInt(result[1], 16),
        g: parseInt(result[2], 16),
        b: parseInt(result[3], 16),
      }
    : null;
}

export function hexToRgba(hex, alpha = 0.5) {
  const rgb = hexToRgb(hex);
  if (!rgb) return hex;
  return `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${alpha})`;
}

export function getSystemTheme() {
  if (typeof window === "undefined") return "light";
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

export function onThemeChange(callback) {
  if (typeof window === "undefined") return;
  const darkModeQuery = window.matchMedia("(prefers-color-scheme: dark)");
  darkModeQuery.addEventListener("change", (event) => {
    callback(event.matches ? "dark" : "light");
  });
  callback(getSystemTheme());
}

export function updateMetaTags(options = {}) {
  if (typeof window === "undefined") return;

  const defaults = {
    title: `${BRAND.name} | Konuları öğren, başarıyı kazan`,
    description: BRAND.description,
    image: BRAND.icons.social.ogImage,
    url: window.location.href,
  };

  const config = { ...defaults, ...options };
  setMetaTag("og:title", config.title);
  setMetaTag("og:description", config.description);
  setMetaTag("og:image", config.image);
  setMetaTag("og:url", config.url);
  setMetaTag("twitter:title", config.title);
  setMetaTag("twitter:description", config.description);
  setMetaTag("twitter:image", config.image);
}

function setMetaTag(name, content) {
  let tag = document.querySelector(`meta[property="${name}"], meta[name="${name}"]`);
  if (!tag) {
    tag = document.createElement("meta");
    tag.setAttribute(name.startsWith("og:") ? "property" : "name", name);
    document.head.appendChild(tag);
  }
  tag.setAttribute("content", content);
}

export default BRAND;
