import {
  ArrowLeft, ArrowRight, BarChart3, BookOpen, Bot, CheckCircle2, ChevronDown,
  Flame, GraduationCap, LockKeyhole, LogIn, Mail, ShieldCheck, Sparkles,
  Target, Trophy, UserRound, Video,
} from "lucide-react";
import { ClerkLoaded, ClerkLoading, SignedIn, SignedOut } from "@clerk/clerk-react";
import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { PublicFooter } from "../components/public/PublicFooter";
import { PublicHeader } from "../components/public/PublicHeader";
import { GhostButton, PrimaryButton } from "../components/ui/Buttons";
import { brandConfig } from "../config/brand";
import { clerkAuthReady, hasAuthSession } from "../lib/supabaseAuth";

const entryBenefits = [
  ["Kişisel rota", "Hedeflerine göre günlük çalışma planın oluşur.", Target],
  ["Mini test", "Kısa testlerle konularını pekiştir, ilerlemeni gör.", BookOpen],
  ["Yanlış analizi", "Yanlışlarını anla, aynı hatayı tekrar etme.", BarChart3],
];

const features = [
  ["Konu anlatımları", "8. sınıf kazanımlarını kısa, odaklı anlatımlarla tekrar et.", BookOpen],
  ["Mini testler", "Konuyu bitirir bitirmez ölç, eksiklerini anında gör.", Target],
  ["Yanlış analizi", "Hatalarını ders ve konu bazında çalışma planına dönüştür.", BarChart3],
  ["Derslit önerileri", "Bugün hangi derse odaklanacağını veriye göre netleştir.", Bot],
  ["Günlük seri & XP", "Çalışma emeğini seriye, XP’ye ve ilerleme kartlarına yansıt.", Flame],
  ["Video + ilerleme", "Konu videosunu izle, bağlı testi çöz ve gelişimini takip et.", Video],
];

const lessons = [
  ["Türkçe", BookOpen], ["Matematik", Target], ["Fen Bilimleri", Sparkles],
  ["T.C. İnkılap", Trophy], ["İngilizce", UserRound],
];

const steps = [
  ["Konunu seç", "Bugün çalışacağın dersi ve konuyu belirle."],
  ["Kısa anlatımı öğren", "Ana fikri toparla, sonra soruya geç."],
  ["Mini testi çöz", "Konuya bağlı sorularla seviyeni ölç."],
  ["Eksiklerini kapat", "Derslit önerisiyle yanlışlarını tekrar planına bağla."],
];

const faqs = [
  ["KonuKazan kimler için uygundur?", "Özellikle 8. sınıf LGS hazırlığı yapan öğrenciler ve süreci takip etmek isteyen veliler için tasarlandı."],
  ["Hangi dersler mevcut?", "Türkçe, Matematik, Fen Bilimleri, T.C. İnkılap Tarihi ve İngilizce ana dersleri desteklenir."],
  ["Derslit nasıl çalışır?", "Testlerini ve zayıf konularını analiz ederek bugünkü en anlamlı çalışma adımını önerir."],
  ["Mini testler nasıl kullanılır?", "Her konu sonrasında kısa bir test çözerek başarı oranını ve yanlış konu dağılımını görebilirsin."],
  ["Günlük seri sistemi nedir?", "Her gün küçük bir hedefi tamamlamanı görünür kılar ve çalışmayı alışkanlığa dönüştürür."],
];

const slideLabels = ["Başlangıç", "Araçlar", "Derslit", "Çalışma sistemi", "Merak edilenler", "Başla"];

export function Landing() {
  const navigate = useNavigate();
  const location = useLocation();
  const railRef = useRef(null);
  const wheelLockRef = useRef(false);
  const [activeSlide, setActiveSlide] = useState(0);

  function scrollToSlide(index) {
    const nextIndex = Math.max(0, Math.min(slideLabels.length - 1, index));
    railRef.current?.querySelector(`[data-slide-index="${nextIndex}"]`)?.scrollIntoView({
      behavior: "smooth", block: "nearest", inline: "start",
    });
  }

  useEffect(() => {
    const rail = railRef.current;
    if (!rail) return undefined;
    const slides = [...rail.querySelectorAll("[data-slide-index]")];
    const observer = new IntersectionObserver((entries) => {
      const visible = entries.filter((entry) => entry.isIntersecting).sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
      if (visible) setActiveSlide(Number(visible.target.dataset.slideIndex));
    }, { root: rail, threshold: [0.5, 0.7, 0.9] });
    slides.forEach((slide) => observer.observe(slide));
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const rail = railRef.current;
    if (!rail) return undefined;
    function onWheel(event) {
      if (!window.matchMedia("(min-width: 768px)").matches || Math.abs(event.deltaX) >= Math.abs(event.deltaY)) return;
      event.preventDefault();
      if (wheelLockRef.current || Math.abs(event.deltaY) < 12) return;
      const current = Math.round(rail.scrollLeft / Math.max(rail.clientWidth, 1));
      const next = Math.max(0, Math.min(slideLabels.length - 1, current + (event.deltaY > 0 ? 1 : -1)));
      if (next === current) return;
      wheelLockRef.current = true;
      scrollToSlide(next);
      window.setTimeout(() => { wheelLockRef.current = false; }, 620);
    }
    rail.addEventListener("wheel", onWheel, { passive: false });
    return () => rail.removeEventListener("wheel", onWheel);
  }, []);

  useEffect(() => {
    if (!location.hash) return;
    document.querySelector(location.hash)?.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "start" });
  }, [location.hash]);

  function handleRailKeyDown(event) {
    if (["ArrowRight", "PageDown"].includes(event.key)) { event.preventDefault(); scrollToSlide(activeSlide + 1); }
    if (["ArrowLeft", "PageUp"].includes(event.key)) { event.preventDefault(); scrollToSlide(activeSlide - 1); }
    if (event.key === "Home") scrollToSlide(0);
    if (event.key === "End") scrollToSlide(slideLabels.length - 1);
  }

  return (
    <main className="kk-editorial-landing kk-entry-landing kk-horizontal-landing page-enter min-h-dvh overflow-hidden" id="hero">
      <PublicHeader />
      <div ref={railRef} className="kk-horizontal-rail" tabIndex="0" onKeyDown={handleRailKeyDown} aria-label="KonuKazan ana sayfa bölümleri">
        <section className="kk-horizontal-slide kk-horizontal-hero" data-slide-index="0" aria-labelledby="landing-main-title">
          <div className="kk-entry-hero mx-auto">
            <div className="kk-entry-hero-copy">
              <div className="kk-entry-kicker"><GraduationCap size={18} />8. sınıf öğrencileri için</div>
              <h1 id="landing-main-title">LGS çalışmasını<em>daha akıllıca yönet.</em></h1>
              <p>Konu takibi, mini test, yanlış analizi ve günlük çalışma rotan tek bir sakin alanda.</p>
              <div className="kk-entry-hero-actions"><LandingHeroPrimaryAction navigate={navigate} /><span><ShieldCheck size={17} /> Ücretsiz ve taahhütsüz</span></div>
            </div>
            <div className="kk-entry-hero-mark" aria-hidden="true"><img src={brandConfig.brandImage || brandConfig.appIcon} alt="" /><span>Her gün<br />daha iyi</span></div>
          </div>
          <div className="kk-entry-benefits" aria-label="KonuKazan temel faydaları">
            {entryBenefits.map(([title, detail, Icon]) => <article key={title}><span><Icon size={22} /></span><div><strong>{title}</strong><p>{detail}</p></div></article>)}
          </div>
        </section>

        <section id="features" className="kk-horizontal-slide kk-horizontal-tools" data-slide-index="1" aria-labelledby="tools-title">
          <SlideIntro count="02" eyebrow="Çalışma araçları" title="İhtiyacın olan her şey, tek sakin çalışma alanında." id="tools-title" />
          <div className="kk-horizontal-feature-grid">
            {features.map(([title, detail, Icon]) => <article key={title}><Icon size={22} /><div><h3>{title}</h3><p>{detail}</p></div><ArrowRight size={17} /></article>)}
          </div>
          <div className="kk-horizontal-lesson-row" aria-label="Desteklenen dersler">
            {lessons.map(([title, Icon]) => <button key={title} type="button" onClick={() => navigate("/app/path")}><Icon size={16} />{title}</button>)}
          </div>
        </section>

        <section className="kk-horizontal-slide kk-horizontal-derslit" data-slide-index="2" aria-labelledby="derslit-title">
          <div className="kk-horizontal-dark-copy">
            <span><Bot size={17} /> Derslit akıllı öneri</span>
            <h2 id="derslit-title">Sen ilerle,<em>Derslit doğru yönü göstersin.</em></h2>
            <p>Testlerin, tekrarların ve eksik konuların analiz edilir; bir sonraki adımı tahmin etmek yerine net bir rotayla ilerlersin.</p>
            <button type="button" onClick={() => navigate("/app/coach")}>Derslit’i Keşfet <ArrowRight size={18} /></button>
          </div>
          <div className="kk-horizontal-insight" aria-label="Derslit çalışma önerisi örneği">
            <div className="kk-horizontal-insight-head"><span>Bugünkü çalışma</span><strong>18 Temmuz</strong></div>
            <h3>Matematikte problem sorularına odaklan.</h3>
            <p>Son sonuçlarına göre 20 soru ve kısa bir tekrar bugün en iyi hamle.</p>
            <div className="kk-horizontal-progress"><span /></div>
            {["Konu tekrar edildi", "Mini test çözüldü", "Yanlış analiz edildi", "Yeni öneri hazır"].map((item) => <div className="kk-horizontal-check" key={item}><CheckCircle2 size={18} />{item}</div>)}
          </div>
        </section>

        <section id="how" className="kk-horizontal-slide kk-horizontal-process" data-slide-index="3" aria-labelledby="process-title">
          <SlideIntro count="04" eyebrow="Nasıl çalışır?" title="Dört adımda sakin bir çalışma rotası." id="process-title" />
          <div className="kk-horizontal-step-line">
            {steps.map(([title, detail], index) => <article key={title}><span>{String(index + 1).padStart(2, "0")}</span><div><h3>{title}</h3><p>{detail}</p></div></article>)}
          </div>
          <div className="kk-horizontal-process-note"><Sparkles size={19} /><p>Her tamamlanan adım, bir sonraki çalışmanı daha net hâle getirir.</p></div>
        </section>

        <section id="faq" className="kk-horizontal-slide kk-horizontal-faq" data-slide-index="4" aria-labelledby="faq-title">
          <SlideIntro count="05" eyebrow="Merak edilenler" title="Kısa ve net cevaplar." id="faq-title" />
          <div className="kk-horizontal-faq-grid">
            {faqs.map(([question, answer], index) => <details key={question} open={index === 0}><summary><span>{question}</span><ChevronDown size={18} /></summary><p>{answer}</p></details>)}
          </div>
        </section>

        <section id="contact" className="kk-horizontal-slide kk-horizontal-final" data-slide-index="5" aria-labelledby="final-title">
          <div className="kk-horizontal-final-copy">
            <span><LockKeyhole size={17} /> Çalışma rotan hazır</span>
            <h2 id="final-title">Bugün ne çalışacağını<em>netleştir.</em></h2>
            <p>Konu anlatımları, mini testler, yanlış analizi ve Derslit önerileriyle kaldığın yerden devam et.</p>
            <LandingBottomAuthActions navigate={navigate} />
          </div>
          <LandingSignInBand navigate={navigate} />
          <PublicFooter />
        </section>
      </div>

      <nav className="kk-horizontal-pagination" aria-label="Ana sayfa bölüm seçici">
        <button type="button" onClick={() => scrollToSlide(activeSlide - 1)} disabled={activeSlide === 0} aria-label="Önceki bölüm"><ArrowLeft size={17} /></button>
        <div>{slideLabels.map((label, index) => <button key={label} type="button" className={index === activeSlide ? "is-active" : ""} onClick={() => scrollToSlide(index)} aria-label={`${label} bölümüne git`} aria-current={index === activeSlide ? "step" : undefined}><span>{label}</span></button>)}</div>
        <span>{String(activeSlide + 1).padStart(2, "0")} / {String(slideLabels.length).padStart(2, "0")}</span>
        <button type="button" onClick={() => scrollToSlide(activeSlide + 1)} disabled={activeSlide === slideLabels.length - 1} aria-label="Sonraki bölüm"><ArrowRight size={17} /></button>
      </nav>
    </main>
  );
}

function SlideIntro({ count, eyebrow, title, id }) {
  return <header className="kk-horizontal-slide-intro"><span>{count}</span><div><p>{eyebrow}</p><h2 id={id}>{title}</h2></div></header>;
}

function LandingBottomAuthActions({ navigate }) {
  const appButton = <PrimaryButton onClick={() => navigate("/app/dashboard")}>Dashboard’a Git</PrimaryButton>;
  const authButtons = <><PrimaryButton onClick={() => navigate("/sign-up")}>Ücretsiz Başla</PrimaryButton><GhostButton onClick={() => navigate("/sign-in")}>Giriş Yap</GhostButton></>;
  if (!clerkAuthReady) return hasAuthSession() ? appButton : authButtons;
  return <><ClerkLoading><span className="h-12 w-36 rounded-2xl bg-neutral-200" /></ClerkLoading><ClerkLoaded><SignedIn>{appButton}</SignedIn><SignedOut>{authButtons}</SignedOut></ClerkLoaded></>;
}

function LandingHeroPrimaryAction({ navigate }) {
  const dashboardButton = <button type="button" onClick={() => navigate("/app/dashboard")} className="kk-editorial-story-button">Dashboard’a Git<ArrowRight size={18} /></button>;
  const signUpButton = <button type="button" onClick={() => navigate("/sign-up")} className="kk-editorial-story-button">Ücretsiz Başla<ArrowRight size={18} /></button>;
  if (!clerkAuthReady) return hasAuthSession() ? dashboardButton : signUpButton;
  return <><ClerkLoading><span className="kk-editorial-action-skeleton" aria-hidden="true" /></ClerkLoading><ClerkLoaded><SignedIn>{dashboardButton}</SignedIn><SignedOut>{signUpButton}</SignedOut></ClerkLoaded></>;
}

function LandingSignInBand({ navigate }) {
  const [email, setEmail] = useState("");
  function continueWithEmail(event) {
    event.preventDefault();
    const query = email.trim() ? `?identifier=${encodeURIComponent(email.trim())}` : "";
    navigate(`/sign-in${query}`);
  }
  const memberCard = (
    <div className="kk-horizontal-signin-card is-member">
      <span><CheckCircle2 size={17} /> Oturumun açık</span>
      <h3>Rotan seni bekliyor.</h3>
      <p>Bugünkü çalışmana ve ilerleme verilerine doğrudan devam et.</p>
      <button type="button" onClick={() => navigate("/app/dashboard")}>Dashboard’a Git <ArrowRight size={17} /></button>
    </div>
  );
  const guestCard = (
    <div className="kk-horizontal-signin-card">
      <span><LogIn size={17} /> Zaten hesabın varsa</span>
      <h3>Kaldığın yerden devam et.</h3>
      <form onSubmit={continueWithEmail}>
        <label><Mail size={18} /><input value={email} onChange={(event) => setEmail(event.target.value)} type="email" placeholder="E-posta adresin" aria-label="E-posta adresin" /></label>
        <button type="submit">Devam <ArrowRight size={17} /></button>
      </form>
      <p>Hesabın yok mu? <button type="button" onClick={() => navigate("/sign-up")}>Ücretsiz kayıt ol</button></p>
    </div>
  );
  if (!clerkAuthReady) return hasAuthSession() ? memberCard : guestCard;
  return <><ClerkLoading><div className="kk-horizontal-signin-card is-loading" aria-hidden="true" /></ClerkLoading><ClerkLoaded><SignedIn>{memberCard}</SignedIn><SignedOut>{guestCard}</SignedOut></ClerkLoaded></>;
}
