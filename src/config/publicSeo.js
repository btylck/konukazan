import { blogPosts } from "../data/blogPosts.js";

export const SITE_URL = "https://www.konukazan.com";
export const SITE_NAME = "KonuKazan";
export const DEFAULT_OG_IMAGE = `${SITE_URL}/og-image.png?v=8`;

const coreRoutes = [
  {
    pathname: "/",
    title: "KonuKazan | LGS Konu Anlatımı, Mini Test ve Çalışma Takibi",
    description: "KonuKazan, 8. sınıf ve LGS öğrencileri için konu anlatımı, mini test, yanlış analizi ve günlük çalışma rotası sunan eğitim platformudur.",
    heading: "LGS çalışmanı KonuKazan ile daha düzenli yönet",
    summary: "Konu anlatımlarını tekrar et, mini testlerle kendini ölç ve eksiklerine göre günlük çalışma rotanı oluştur.",
    priority: "1.0",
    changefreq: "weekly",
    schemaType: "WebPage",
  },
  {
    pathname: "/hakkinda",
    title: "Batu Yalçuk | KonuKazan Kurucusu ve Geliştiricisi",
    description: "Batu Yalçuk, LGS odaklı eğitim platformu KonuKazan'ın kurucusu ve geliştiricisidir. KonuKazan'ın amacı ve geliştirme yaklaşımı hakkında bilgi alın.",
    heading: "Batu Yalçuk ve KonuKazan hakkında",
    summary: "KonuKazan, kurucusu ve geliştiricisi Batu Yalçuk tarafından LGS öğrencilerinin bugün ne çalışacağını netleştirmek için geliştirilmektedir.",
    priority: "0.8",
    changefreq: "monthly",
    schemaType: "AboutPage",
  },
  {
    pathname: "/bloglar",
    title: "KonuKazan Blog | 2026 LGS Kaynakları ve Çalışma Rehberleri",
    description: "2026 LGS kaynakları, soru kitapçıkları, çalışma önerileri ve KonuKazan duyuruları tek bir kaynak merkezinde.",
    heading: "KonuKazan LGS kaynak merkezi",
    summary: "Güncel LGS kaynaklarını incele ve çalışma sürecini düzenleyen kısa, uygulanabilir rehberleri oku.",
    priority: "0.8",
    changefreq: "weekly",
    schemaType: "CollectionPage",
  },
  {
    pathname: "/obp-hesaplama",
    title: "LGS OBP Hesaplama ve Tercih Merkezi | KonuKazan",
    description: "LGS OBP puanını hesapla, okul başarı puanının nasıl bulunduğunu öğren ve tercih hazırlığını KonuKazan ile düzenle.",
    heading: "LGS OBP hesaplama ve tercih merkezi",
    summary: "6, 7 ve 8. sınıf yıl sonu başarı puanlarını kullanarak OBP sonucunu hesapla ve tercih hazırlığını tek yerde düzenle.",
    priority: "0.9",
    changefreq: "monthly",
    schemaType: "WebPage",
  },
];

const blogRoutes = blogPosts.map((post) => ({
  pathname: `/bloglar/${post.id}`,
  title: `${post.title} | KonuKazan Blog`,
  description: post.description,
  heading: post.title,
  summary: post.description,
  priority: post.featured ? "0.8" : "0.7",
  changefreq: "monthly",
  schemaType: "BlogPosting",
  post,
}));

export const publicSeoRoutes = [...coreRoutes, ...blogRoutes];

export function normalizePublicPath(pathname = "/") {
  if (pathname === "/blog") return "/bloglar";
  if (pathname === "/obp-hesapla") return "/obp-hesaplama";
  return pathname.length > 1 ? pathname.replace(/\/$/, "") : pathname;
}

export function getPublicSeo(pathname) {
  const normalized = normalizePublicPath(pathname);
  return publicSeoRoutes.find((route) => route.pathname === normalized) || null;
}

export function absolutePublicUrl(pathname = "/") {
  return new URL(pathname, SITE_URL).toString();
}

export function createPageStructuredData(route) {
  if (!route) return null;

  const url = absolutePublicUrl(route.pathname);
  const base = {
    "@context": "https://schema.org",
    "@type": route.schemaType,
    "@id": `${url}#page`,
    url,
    name: route.title,
    headline: route.heading,
    description: route.description,
    inLanguage: "tr-TR",
    isPartOf: { "@id": `${SITE_URL}/#website` },
    about: { "@id": `${SITE_URL}/#organization` },
  };

  if (route.pathname === "/hakkinda") {
    return {
      ...base,
      mainEntity: { "@id": `${SITE_URL}/hakkinda#batu-yalcuk` },
      about: [
        { "@id": `${SITE_URL}/hakkinda#batu-yalcuk` },
        { "@id": `${SITE_URL}/#organization` },
      ],
    };
  }

  if (route.schemaType !== "BlogPosting") return base;

  return {
    ...base,
    datePublished: route.post.publishedAt,
    dateModified: route.post.publishedAt,
    author: { "@id": `${SITE_URL}/#organization` },
    publisher: { "@id": `${SITE_URL}/#organization` },
    mainEntityOfPage: { "@id": `${url}#page` },
    image: DEFAULT_OG_IMAGE,
  };
}
