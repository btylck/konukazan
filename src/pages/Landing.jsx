import { ClerkLoaded, ClerkLoading, SignedIn, SignedOut } from "@clerk/clerk-react";
import {
  ArrowRight, BarChart3, BookOpen, Bot, CalendarDays, Check, CheckCircle2,
  ChevronRight, Clock3, GraduationCap, Play, Route, ShieldCheck, Sparkles, Target,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { PublicFooter } from "../components/public/PublicFooter";
import { PublicHeader } from "../components/public/PublicHeader";
import { clerkAuthReady, hasAuthSession } from "../lib/supabaseAuth";

const proofItems = [
  ["6", "LGS dersi"],
  ["2.126+", "özenle hazırlanmış soru"],
  ["53", "takip edilen konu"],
  ["1", "sana özel günlük rota"],
];

const week = [
  ["Pzt", 82], ["Sal", 58], ["Çar", 100], ["Per", 70], ["Cum", 45], ["Cmt", 88], ["Paz", 64],
];

export function Landing() {
  const navigate = useNavigate();

  return (
    <main className="kk-vertical-landing page-enter" id="hero">
      <PublicHeader />

      <section className="kk-vl-hero" aria-labelledby="landing-main-title">
        <div className="kk-vl-container kk-vl-hero-grid">
          <div className="kk-vl-hero-copy">
            <span className="kk-vl-kicker"><GraduationCap size={17} /> 8. sınıf öğrencileri için</span>
            <h1 id="landing-main-title">LGS yolunda<br /><em>her gün bir adım önde.</em></h1>
            <p>Konu takibi, mini testler, yanlış analizi ve sana özel günlük çalışma rotası. Ne çalışacağını düşünmeden, hedefine odaklan.</p>
            <div className="kk-vl-actions">
              <LandingPrimaryAction navigate={navigate} />
              <a href="#today">Nasıl çalışır? <ArrowRight size={17} /></a>
            </div>
            <span className="kk-vl-trust"><ShieldCheck size={16} /> Ücretsiz başla · Taahhüt yok</span>
          </div>

          <div className="kk-vl-hero-visual" aria-label="KonuKazan ile çalışan öğrenci">
            <div className="kk-vl-photo-frame"><img src="/landing/hero-student-study.png" alt="Masa başında LGS için çalışan öğrenci" /></div>
            <article className="kk-vl-progress-card">
              <header><div><span>Bugünkü ilerleme</span><strong>%72</strong></div><Target size={20} /></header>
              <div className="kk-vl-progress-track"><span /></div>
              <ul>
                <li><CheckCircle2 size={16} /> Türkçe · Sözcükte anlam <b>Tamamlandı</b></li>
                <li><Clock3 size={16} /> Matematik · Çarpanlar <b>12 dk</b></li>
                <li><BookOpen size={16} /> Fen · Mevsimler <b>Sırada</b></li>
              </ul>
            </article>
            <span className="kk-vl-streak"><Sparkles size={17} /><b>7 günlük seri</b> Devam et!</span>
          </div>
        </div>
      </section>

      <section className="kk-vl-proof" aria-label="KonuKazan içerik kapsamı">
        <div className="kk-vl-container">
          <p>LGS hazırlığının bütün parçaları tek yerde</p>
          <div>{proofItems.map(([value, label]) => <article key={label}><strong>{value}</strong><span>{label}</span></article>)}</div>
        </div>
      </section>

      <section className="kk-vl-section kk-vl-today" id="today" aria-labelledby="today-title">
        <div className="kk-vl-container">
          <SectionHeading eyebrow="Her gün net bir plan" title="Planın hazır. Sıra sende." id="today-title">
            KonuKazan, ilerlemene göre günlük rotanı oluşturur. Sen yalnızca ilk adıma başlarsın.
          </SectionHeading>
          <div className="kk-vl-dashboard">
            <aside>
              <span className="kk-vl-avatar">M</span>
              <div><small>Günaydın, Merhaba</small><strong>Bugünkü hedefin hazır.</strong></div>
              <nav aria-label="Örnek çalışma menüsü">
                <span className="is-active"><Route size={18} /> Günlük rota</span>
                <span><BookOpen size={18} /> Derslerim</span>
                <span><BarChart3 size={18} /> İlerlemem</span>
              </nav>
              <div className="kk-vl-week-goal"><span>Haftalık hedef</span><strong>4 / 5 gün</strong><div><i /></div></div>
            </aside>
            <div className="kk-vl-route-panel">
              <header><div><span>18 Temmuz · Cuma</span><h3>Bugünkü Rotan</h3></div><b>35 dakika</b></header>
              <div className="kk-vl-route-list">
                <RouteItem icon={BookOpen} tone="blue" subject="Türkçe" title="Sözcükte Anlam" meta="Kısa tekrar · 8 soru" status="Tamamlandı" done />
                <RouteItem icon={Target} tone="violet" subject="Matematik" title="Çarpanlar ve Katlar" meta="Mini test · 10 soru" status="Şimdi başla" active />
                <RouteItem icon={Sparkles} tone="green" subject="Fen Bilimleri" title="Mevsimler ve İklim" meta="Konu anlatımı · 12 dk" status="Sırada" />
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="kk-vl-section kk-vl-feature" id="features" aria-labelledby="mini-test-title">
        <div className="kk-vl-container kk-vl-feature-grid">
          <div className="kk-vl-feature-copy">
            <span className="kk-vl-number">01</span>
            <SectionHeading eyebrow="Mini test" title="Öğrendiğini hemen ölç." id="mini-test-title">
              Uzun denemeler yerine konuya odaklanan kısa testler. Sonucunu anında gör, eksiklerini beklemeden kapat.
            </SectionHeading>
            <FeatureList items={["Konuya özel kısa testler", "Anlık doğru ve yanlış analizi", "Her soruda anlaşılır çözüm"]} />
          </div>
          <div className="kk-vl-test-card">
            <header><span>Matematik · Çarpanlar</span><b>4 / 10</b></header>
            <div className="kk-vl-question-progress"><i /></div>
            <small>SORU 4</small>
            <h3>36 sayısının pozitif tam sayı çarpanlarından kaç tanesi çift sayıdır?</h3>
            <div className="kk-vl-options"><button>A <span>3</span></button><button className="is-selected">B <span>4</span></button><button>C <span>5</span></button><button>D <span>6</span></button></div>
            <button className="kk-vl-next">Sonraki soru <ArrowRight size={17} /></button>
          </div>
        </div>
      </section>

      <section className="kk-vl-section kk-vl-feature kk-vl-feature-soft" aria-labelledby="analysis-title">
        <div className="kk-vl-container kk-vl-feature-grid is-reversed">
          <div className="kk-vl-analysis-card">
            <header><div><span>Son 30 gün</span><h3>Yanlışlarının haritası</h3></div><BarChart3 size={22} /></header>
            <div className="kk-vl-score-ring"><strong>%68</strong><span>genel başarı</span></div>
            <div className="kk-vl-bars">
              {[["Matematik", 54], ["Türkçe", 78], ["Fen Bilimleri", 66], ["İnkılap Tarihi", 84]].map(([label, value]) => <div key={label}><span>{label}<b>%{value}</b></span><i><em style={{ width: `${value}%` }} /></i></div>)}
            </div>
            <p><Sparkles size={16} /> En çok gelişim fırsatın: <b>Matematik · Çarpanlar</b></p>
          </div>
          <div className="kk-vl-feature-copy">
            <span className="kk-vl-number">02</span>
            <SectionHeading eyebrow="Yanlış analizi" title="Hatanı gör. Nedenini anla." id="analysis-title">
              Yanlışlarını yalnızca saymıyoruz. Hangi konuda, hangi hata türünde zorlandığını gösterip bir sonraki adımı netleştiriyoruz.
            </SectionHeading>
            <FeatureList items={["Ders ve konu bazında analiz", "Gelişimi gösteren sade raporlar", "Eksik konuya özel tekrar önerisi"]} />
          </div>
        </div>
      </section>

      <section className="kk-vl-section kk-vl-derslit" id="derslit" aria-labelledby="derslit-title">
        <div className="kk-vl-container kk-vl-feature-grid">
          <div className="kk-vl-feature-copy">
            <span className="kk-vl-number">03</span>
            <SectionHeading eyebrow="Derslit" title="Takıldığında yalnız değilsin." id="derslit-title">
              Derslit, son çalışmalarını yorumlar; hatanı açıklar ve sana uygulanabilir bir sonraki adım önerir.
            </SectionHeading>
            <blockquote>“Çarpanlar konusunda işlem sırasını doğru kuruyorsun. Şimdi ortak bölen sorularına odaklanalım.”</blockquote>
            <button type="button" onClick={() => navigate("/app/coach")}>Derslit’i keşfet <ArrowRight size={17} /></button>
          </div>
          <div className="kk-vl-coach-visual">
            <img src="/landing/derslit-teacher.png" alt="Derslit çalışma anlatımı yapan öğretmen" />
            <button type="button" aria-label="Derslit anlatımını oynat"><Play size={22} fill="currentColor" /></button>
            <div><Bot size={21} /><span><b>Önerilen aksiyon</b>Çarpanlar · 8 soruluk mini test</span><ChevronRight size={18} /></div>
          </div>
        </div>
      </section>

      <section className="kk-vl-section kk-vl-route" aria-labelledby="route-title">
        <div className="kk-vl-container">
          <SectionHeading eyebrow="Kişisel rota" title="Hedefe giden yol, sana özel." id="route-title">
            Her öğrencinin eksiği ve çalışma temposu farklı. Rotan, sonuçlarınla birlikte güncellenir.
          </SectionHeading>
          <div className="kk-vl-route-showcase">
            <article><header><span>Bu haftaki çalışma</span><strong>164 dk</strong></header><div className="kk-vl-week-chart">{week.map(([day, height], index) => <div key={day}><i style={{ height: `${height}%` }} className={index === 2 ? "is-best" : ""} /><span>{day}</span></div>)}</div></article>
            <article className="kk-vl-next-goal"><CalendarDays size={24} /><span>Sıradaki hedef</span><h3>Matematikte %70 başarıya ulaş</h3><div><i /></div><p>Hedefe <b>12 doğru</b> kaldı</p><button type="button" onClick={() => navigate("/app/path")}>Rotamı gör <ArrowRight size={17} /></button></article>
            <article className="kk-vl-consistency"><Sparkles size={24} /><strong>7</strong><span>günlük seri</span><p>Küçük adımlar, kalıcı başarı.</p></article>
          </div>
        </div>
      </section>

      <section className="kk-vl-final" id="contact">
        <div className="kk-vl-container">
          <span><Target size={22} /></span>
          <h2>LGS yolculuğunu<br /><em>bugün düzene koy.</em></h2>
          <p>Ne çalışacağını düşünmek yerine çalışmaya başla. Kişisel rotan birkaç dakika içinde hazır.</p>
          <LandingPrimaryAction navigate={navigate} />
          <small><ShieldCheck size={15} /> Ücretsiz · Taahhütsüz · İstediğin zaman başlayabilirsin</small>
        </div>
      </section>

      <PublicFooter />
    </main>
  );
}

function SectionHeading({ eyebrow, title, id, children }) {
  return <header className="kk-vl-section-heading"><span>{eyebrow}</span><h2 id={id}>{title}</h2><p>{children}</p></header>;
}

function FeatureList({ items }) {
  return <ul className="kk-vl-feature-list">{items.map((item) => <li key={item}><span><Check size={15} /></span>{item}</li>)}</ul>;
}

function RouteItem({ icon: Icon, tone, subject, title, meta, status, done, active }) {
  return <article className={`${active ? "is-active" : ""} ${done ? "is-done" : ""}`}><span className={`tone-${tone}`}><Icon size={19} /></span><div><small>{subject}</small><strong>{title}</strong><p>{meta}</p></div><b>{done && <CheckCircle2 size={15} />}{status}{active && <ArrowRight size={15} />}</b></article>;
}

function LandingPrimaryAction({ navigate }) {
  const dashboard = <button className="kk-vl-primary" type="button" onClick={() => navigate("/app/dashboard")}>Panele Git <ArrowRight size={18} /></button>;
  const signup = <button className="kk-vl-primary" type="button" onClick={() => navigate("/sign-up")}>Ücretsiz Başla <ArrowRight size={18} /></button>;
  if (!clerkAuthReady) return hasAuthSession() ? dashboard : signup;
  return <><ClerkLoading><span className="kk-vl-action-skeleton" aria-hidden="true" /></ClerkLoading><ClerkLoaded><SignedIn>{dashboard}</SignedIn><SignedOut>{signup}</SignedOut></ClerkLoaded></>;
}
