import { CheckCircle2, UserRound } from "lucide-react";
import { useEffect } from "react";
import { Link } from "react-router-dom";
import { Logo } from "../components/ui/Logo";
import { brandConfig } from "../config/brand";

const siteUrl = "https://www.konukazan.com";
const aboutTitle = "KonuKazan Kurucusu Batu Yalçuk | Hakkında";
const aboutDescription = "KonuKazan, Batu Yalçuk tarafından geliştirilen LGS öğrencilerine yönelik konu anlatımı, test, gelişim takibi ve çalışma motivasyonu platformudur.";
const aboutOgTitle = "KonuKazan Kurucusu Batu Yalçuk";
const aboutOgDescription = "KonuKazan, Batu Yalçuk tarafından geliştirilen LGS odaklı modern bir eğitim platformudur.";
const aboutUrl = `${siteUrl}/hakkinda`;

const personSchema = {
  "@context": "https://schema.org",
  "@type": "ProfilePage",
  "@id": `${siteUrl}/hakkinda#profile`,
  url: `${siteUrl}/hakkinda`,
  name: "Batu Yalçuk - KonuKazan Kurucusu",
  about: {
    "@type": "Person",
    "@id": `${siteUrl}/hakkinda#batu-yalcuk`,
    name: "Batu Yalçuk",
    description: "Batu Yalçuk, KonuKazan adlı LGS odaklı eğitim platformunun kurucusu ve geliştiricisidir.",
    url: aboutUrl,
    worksFor: {
      "@type": "EducationalOrganization",
      "@id": `${siteUrl}/#organization`,
      name: "KonuKazan",
      url: siteUrl,
    },
  },
  mainEntity: {
    "@type": "Person",
    "@id": `${siteUrl}/hakkinda#batu-yalcuk`,
    name: "Batu Yalçuk",
    description: "Batu Yalçuk, KonuKazan adlı LGS odaklı eğitim platformunun kurucusu ve geliştiricisidir.",
    url: aboutUrl,
    worksFor: {
      "@type": "EducationalOrganization",
      "@id": `${siteUrl}/#organization`,
      name: "KonuKazan",
      url: siteUrl,
    },
  },
};

const values = [
  ["Öğrenci odaklı", "LGS öğrencisinin her gün neye çalışacağını daha net görmesini hedefler."],
  ["Sade ve anlaşılır", "Konu, test, yanlış ve gelişim takibini karmaşıklaştırmadan sunar."],
  ["Gelişim takibi", "Öğrencinin eksiklerini ve ilerlemesini görünür hale getirir."],
  ["Motive edici çalışma", "Düzenli çalışma alışkanlığını destekleyen sakin bir deneyim oluşturur."],
];

export function AboutPage() {
  useEffect(() => {
    const previousTitle = document.title;
    const previousMeta = captureFounderMeta();

    document.title = aboutTitle;
    setMetaAttribute("name", "description", aboutDescription);
    setMetaAttribute("property", "og:title", aboutOgTitle);
    setMetaAttribute("property", "og:description", aboutOgDescription);
    setMetaAttribute("property", "og:url", aboutUrl);
    setMetaAttribute("property", "og:type", "profile");
    setMetaAttribute("name", "twitter:card", "summary_large_image");
    setMetaAttribute("name", "twitter:title", aboutOgTitle);
    setMetaAttribute("name", "twitter:description", aboutOgDescription);
    setMetaAttribute("name", "twitter:url", aboutUrl);

    return () => {
      document.title = previousTitle;
      restoreFounderMeta(previousMeta);
    };
  }, []);

  return (
    <main className="kk-public-about-page min-h-dvh">
      <script type="application/ld+json">{JSON.stringify(personSchema)}</script>

      <nav className="kk-about-page-nav">
        <div>
          <Logo />
          <div>
            <Link to="/">Ana Sayfa</Link>
            <Link to="/bloglar">Bloglar</Link>
            <Link to="/sign-in">Giriş</Link>
          </div>
        </div>
      </nav>

      <section className="kk-about-page-hero">
        <p>KonuKazan hakkında</p>
        <h1>KonuKazan’ın Kurucusu Batu Yalçuk</h1>
        <span>KonuKazan, Batu Yalçuk tarafından geliştirilen LGS odaklı modern bir eğitim platformudur.</span>
      </section>

      <section className="kk-about-page-content">
        <article className="kk-about-identity-card" aria-label="KonuKazan kurucu kimliği">
          <dl>
            <div>
              <dt>Kurucu ve geliştirici</dt>
              <dd>Batu Yalçuk</dd>
            </div>
            <div>
              <dt>Platform</dt>
              <dd>KonuKazan</dd>
            </div>
            <div>
              <dt>Alan adı</dt>
              <dd>konukazan.com</dd>
            </div>
            <div>
              <dt>Odak</dt>
              <dd>LGS öğrencileri için konu anlatımı, test, gelişim takibi ve çalışma motivasyonu</dd>
            </div>
            <div>
              <dt>Amaç</dt>
              <dd>Öğrencilerin LGS’ye daha düzenli ve motive hazırlanmasına yardımcı olmak</dd>
            </div>
          </dl>
        </article>

        <article className="kk-about-page-founder">
          <div className="kk-founder-mark">
            <UserRound size={24} />
          </div>
          <div>
            <p className="kk-about-eyebrow">Kurucu / geliştirici</p>
            <h2>Ben Batu Yalçuk.</h2>
            <p>
              KonuKazan’ı, öğrencilerin sadece test çözdüğü sıradan bir site olarak değil; hangi konuda zorlandığını
              görebildiği, gelişimini takip edebildiği ve her gün neye çalışması gerektiğini anlayabildiği modern
              bir çalışma sistemi olarak tasarlıyorum.
            </p>
            <p>
              Amacım, LGS’ye hazırlanan öğrenciler için sade, hızlı, anlaşılır ve gerçekten işe yarayan bir platform
              oluşturmak. KonuKazan’da öğrenciler konu çalışabilir, test çözebilir, yanlışlarını görebilir, ilerlemesini
              takip edebilir ve çalışma düzenini daha motive edici hale getirebilir.
            </p>
            <p>
              KonuKazan, öğrenci gözüyle düşünülmüş bir projedir. Çünkü iyi bir eğitim platformu sadece bilgi vermemeli;
              öğrencinin ne yapacağını netleştirmeli, gelişimini göstermeli ve çalışmayı daha kolay hale getirmelidir.
            </p>
          </div>
        </article>

        <div className="kk-about-page-grid">
          <article>
            <span>Amacımız</span>
            <p>KonuKazan’ın amacı, LGS öğrencilerine daha planlı, daha anlaşılır ve daha motive edici bir çalışma deneyimi sunmak.</p>
          </article>
          <article>
            <span>Hedefimiz</span>
            <p>KonuKazan’ı öğrencilerin her gün girip gelişimini takip ettiği, konu eksiklerini gördüğü ve çalışmaya motive olduğu güçlü bir eğitim platformuna dönüştürmek.</p>
          </article>
        </div>

        <div className="kk-about-page-values">
          {values.map(([title, detail]) => (
            <article key={title}>
              <CheckCircle2 size={18} />
              <h3>{title}</h3>
              <p>{detail}</p>
            </article>
          ))}
        </div>
      </section>

      <footer className="kk-about-page-footer">
        <span>{brandConfig.appName} © 2026 — Kurucu ve geliştirici: Batu Yalçuk</span>
      </footer>
    </main>
  );
}

function setMetaAttribute(attribute, key, content) {
  let tag = document.head.querySelector(`meta[${attribute}="${key}"]`);
  if (!tag) {
    tag = document.createElement("meta");
    tag.setAttribute(attribute, key);
    document.head.appendChild(tag);
  }
  tag.setAttribute("content", content);
}

function captureFounderMeta() {
  return [
    ["name", "description"],
    ["property", "og:title"],
    ["property", "og:description"],
    ["property", "og:url"],
    ["property", "og:type"],
    ["name", "twitter:card"],
    ["name", "twitter:title"],
    ["name", "twitter:description"],
    ["name", "twitter:url"],
  ].map(([attribute, key]) => {
    const tag = document.head.querySelector(`meta[${attribute}="${key}"]`);
    return { attribute, key, content: tag?.getAttribute("content") || null, existed: Boolean(tag) };
  });
}

function restoreFounderMeta(previousMeta) {
  previousMeta.forEach(({ attribute, key, content, existed }) => {
    const tag = document.head.querySelector(`meta[${attribute}="${key}"]`);
    if (!tag) return;
    if (!existed) {
      tag.remove();
      return;
    }
    tag.setAttribute("content", content || "");
  });
}
