import { CheckCircle2, UserRound } from "lucide-react";
import { useEffect } from "react";
import { Link } from "react-router-dom";
import { Logo } from "../components/ui/Logo";
import { brandConfig } from "../config/brand";

const siteUrl = "https://www.konukazan.com";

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
    const description = document.querySelector('meta[name="description"]');
    const previousDescription = description?.getAttribute("content");

    document.title = "KonuKazan — LGS Çalışma Platformu | Kurucu Batu Yalçuk";
    description?.setAttribute(
      "content",
      "Batu Yalçuk tarafından geliştirilen KonuKazan, LGS öğrencileri için konu takibi, test çözme, gelişim analizi ve motivasyon platformudur.",
    );

    return () => {
      document.title = previousTitle;
      if (description && previousDescription) description.setAttribute("content", previousDescription);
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
        <h1>KonuKazan’ın Hikayesi</h1>
        <span>KonuKazan, Batu Yalçuk tarafından geliştirilen LGS odaklı modern bir eğitim platformudur.</span>
      </section>

      <section className="kk-about-page-content">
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
        <span>{brandConfig.appName} © 2026 — Kurucu: Batu Yalçuk</span>
      </footer>
    </main>
  );
}
