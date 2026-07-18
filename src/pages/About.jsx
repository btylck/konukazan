import {
  ArrowRight,
  BarChart3,
  BookOpen,
  BrainCircuit,
  CheckCircle2,
  Compass,
  Lightbulb,
  Route,
  Sparkles,
  Target,
} from "lucide-react";
import { Link } from "react-router-dom";
import { PublicFooter } from "../components/public/PublicFooter";
import { PublicHeader } from "../components/public/PublicHeader";

const siteUrl = "https://www.konukazan.com";

const aboutSchema = {
  "@context": "https://schema.org",
  "@type": "AboutPage",
  "@id": `${siteUrl}/hakkinda#about-page`,
  url: `${siteUrl}/hakkinda`,
  name: "KonuKazan Hakkında",
  description: "KonuKazan’ın LGS öğrencileri için geliştirdiği konu, test, analiz ve çalışma rotası sistemini keşfedin.",
  mainEntity: {
    "@type": ["Organization", "EducationalOrganization"],
    "@id": `${siteUrl}/#organization`,
    name: "KonuKazan",
    url: siteUrl,
    founder: {
      "@type": "Person",
      "@id": `${siteUrl}/hakkinda#batu-yalcuk`,
      name: "Batu Yalçuk",
      description: "KonuKazan’ın kurucusu ve geliştiricisi.",
      worksFor: {
        "@type": "Organization",
        name: "YLCK Labs",
      },
    },
  },
};

const identityItems = [
  ["01", "Platform", "KonuKazan"],
  ["02", "Odak", "8. sınıf ve LGS"],
  ["03", "Sistem", "Konu • Test • Analiz • Rota"],
  ["04", "Geliştirici", "Batu Yalçuk / YLCK Labs"],
];

const problemFlow = [
  "Konunu seç",
  "Kısa anlatımı öğren",
  "Mini testle ölç",
  "Eksiklerini çalışma rotasına dönüştür",
];

const studySystem = [
  ["01", "Konu", "Kısa ve odaklı konu anlatımlarıyla ana fikri öğren.", BookOpen],
  ["02", "Test", "Mini testlerle konuyu hemen ölç.", Target],
  ["03", "Analiz", "Yanlışlarını ders ve konu bazında gör.", BarChart3],
  ["04", "Rota", "Derslit önerileriyle sonraki adımını belirle.", Route],
];

const principles = [
  ["01", "Öğrenci odaklı", "Öğrencinin her gün neye çalışacağını daha net görmesini sağlar.", Compass],
  ["02", "Sade ve anlaşılır", "Konu, test ve gelişim takibini karmaşıklaştırmadan bir araya getirir.", Lightbulb],
  ["03", "Gelişim takibi", "Eksikleri ve ilerlemeyi görünür hâle getirir.", BrainCircuit],
  ["04", "Motive edici çalışma", "Düzenli çalışma alışkanlığını sakin bir deneyimle destekler.", Sparkles],
];

export function AboutPage() {
  return (
    <main className="kk-public-about-page kk-journal-page min-h-dvh">
      <script type="application/ld+json">{JSON.stringify(aboutSchema)}</script>
      <PublicHeader />

      <section className="kk-journal-about-hero" aria-labelledby="about-heading">
        <div className="kk-journal-about-copy">
          <p className="kk-journal-eyebrow">KonuKazan hakkında</p>
          <h1 id="about-heading">LGS çalışmasını <em>daha sakin</em> ve anlaşılır hâle getiriyoruz.</h1>
          <p className="kk-journal-lead">
            KonuKazan; konu anlatımı, mini test, yanlış analizi ve günlük çalışma rotasını tek bir yerde
            birleştiren, 8. sınıf öğrencileri için geliştirilmiş modern bir LGS platformudur.
          </p>
          <p className="kk-journal-founder-line">Batu Yalçuk tarafından, YLCK Labs çatısı altında geliştiriliyor.</p>
          <div className="kk-journal-actions">
            <Link to="/sign-up" className="kk-journal-primary">Platformu Keşfet <ArrowRight size={18} /></Link>
            <Link to="/sign-in" className="kk-journal-secondary">Giriş Yap</Link>
          </div>
        </div>
        <AboutProductPreview />
      </section>

      <section className="kk-journal-identity" aria-label="KonuKazan ürün kimliği">
        {identityItems.map(([number, label, value]) => (
          <article key={number}>
            <span>{number}</span>
            <div><small>{label}</small><strong>{value}</strong></div>
          </article>
        ))}
      </section>

      <section className="kk-journal-problem kk-journal-section">
        <div className="kk-journal-section-copy">
          <p className="kk-journal-eyebrow">Neden KonuKazan?</p>
          <h2>Kaynak çok. Asıl sorun, bugün ne çalışacağını bilmek.</h2>
          <p>LGS’ye hazırlanan öğrenciler video, test, not ve denemeler arasında kolayca dağılabilir. KonuKazan, bu dağınıklığı tek bir anlaşılır çalışma rotasına dönüştürür.</p>
        </div>
        <ol className="kk-journal-flow">
          {problemFlow.map((item, index) => (
            <li key={item}><span>{String(index + 1).padStart(2, "0")}</span><strong>{item}</strong></li>
          ))}
        </ol>
      </section>

      <section className="kk-journal-founder">
        <div className="kk-journal-founder-card">
          <p>Kurucu / geliştirici</p>
          <div className="kk-journal-monogram" aria-hidden="true">BY</div>
          <h2>Batu Yalçuk</h2>
          <strong>YLCK Labs</strong>
          <span>KonuKazan’ın kurucusu ve geliştiricisi</span>
        </div>
        <div className="kk-journal-founder-story">
          <p className="kk-journal-eyebrow">Ürünün arkasındaki fikir</p>
          <h2>Bir öğrencinin gözünden tasarlandı.</h2>
          <p>KonuKazan’ı yalnızca test çözülen sıradan bir site olarak değil; öğrencinin hangi konuda zorlandığını görebildiği, gelişimini takip edebildiği ve bugün ne çalışacağını anlayabildiği modern bir çalışma sistemi olarak tasarlıyorum.</p>
          <p>KonuKazan’ın temel fikri basit: iyi bir eğitim platformu yalnızca bilgi vermemeli; öğrencinin bir sonraki adımını netleştirmeli, gelişimini görünür hâle getirmeli ve düzenli çalışmayı kolaylaştırmalıdır.</p>
          <small>Batu Yalçuk — Kurucu ve geliştirici</small>
        </div>
      </section>

      <section className="kk-journal-system kk-journal-section-block">
        <div className="kk-journal-section-heading">
          <p className="kk-journal-eyebrow">KonuKazan nasıl çalışır?</p>
          <h2>Her adım, bir sonraki çalışmanı daha net hâle getirir.</h2>
        </div>
        <div className="kk-journal-system-grid">
          {studySystem.map(([number, title, detail, Icon]) => (
            <article key={number}>
              <span>{number}</span><Icon size={22} />
              <h3>{title}</h3><p>{detail}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="kk-journal-principles kk-journal-section-block">
        <div className="kk-journal-section-heading">
          <p className="kk-journal-eyebrow">Dört temel ilke</p>
          <h2>Sade görünen her kararın arkasında öğrenci deneyimi var.</h2>
        </div>
        <div className="kk-journal-principles-grid">
          {principles.map(([number, title, detail, Icon]) => (
            <article key={number}>
              <div><span>{number}</span><Icon size={21} /></div>
              <h3>{title}</h3><p>{detail}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="kk-journal-future kk-journal-section">
        <div>
          <p className="kk-journal-eyebrow">Amacımız</p>
          <h2>Çalışmayı daha ağır değil, daha anlaşılır hâle getirmek.</h2>
        </div>
        <div className="kk-journal-future-copy">
          <article><span>Bugün</span><p>LGS öğrencilerine planlı, anlaşılır ve motive edici bir çalışma deneyimi sunmak.</p></article>
          <article><span>Gelecek</span><p>KonuKazan’ı öğrencilerin ilerlemesini takip ettiği, eksiklerini gördüğü ve sonraki adımını netleştirdiği güçlü bir eğitim platformuna dönüştürmek.</p></article>
        </div>
      </section>

      <section className="kk-journal-final-wrap">
        <div className="kk-journal-final-cta">
          <p>Çalışma rotan hazır</p>
          <h2>Bugün ne çalışacağını netleştir.</h2>
          <span>Konu anlatımları, mini testler, yanlış analizi ve Derslit önerileriyle kaldığın yerden devam et.</span>
          <div>
            <Link to="/sign-up">Ücretsiz Başla <ArrowRight size={18} /></Link>
            <Link to="/sign-in">Giriş Yap</Link>
          </div>
        </div>
      </section>

      <PublicFooter />
    </main>
  );
}

function AboutProductPreview() {
  return (
    <aside className="kk-journal-product-preview" aria-label="KonuKazan ürün akışı önizlemesi">
      <div className="kk-journal-preview-topline"><span>Bugünkü rota</span><small>18 Temmuz</small></div>
      <h2>Matematik odağı</h2>
      <p>Problem sorularında hız ve doğruluk</p>
      <div className="kk-journal-preview-progress" aria-label="Konu ilerlemesi yüzde 72"><i style={{ width: "72%" }} /></div>
      <div className="kk-journal-preview-grid">
        <article><Target size={20} /><span>Mini test</span><strong>12/15 doğru</strong></article>
        <article><CheckCircle2 size={20} /><span>Tekrar önerisi</span><strong>15 dakika</strong></article>
      </div>
      <div className="kk-journal-derslit-note"><Sparkles size={18} /><div><span>Derslit önerisi</span><strong>Önce problem çözme stratejilerini tekrar et.</strong></div></div>
    </aside>
  );
}
