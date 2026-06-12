import {
  ArrowRight,
  BarChart3,
  BookOpen,
  Bot,
  Flame,
  HelpCircle,
  Menu,
  NotebookPen,
  PlayCircle,
  ShieldCheck,
  Sparkles,
  Target,
  Trophy,
  UserRound,
  Video,
  X,
  Zap,
} from "lucide-react";
import { ClerkLoaded, ClerkLoading, SignedIn, SignedOut, UserButton } from "@clerk/clerk-react";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { GhostButton, PrimaryButton } from "../components/ui/Buttons";
import { Logo } from "../components/ui/Logo";
import { XPBar } from "../components/ui/Counters";
import { brandConfig } from "../config/brand";
import { clerkAuthReady, hasAuthSession } from "../lib/supabaseAuth";

const navItems = [
  ["Ana Sayfa", "#hero"],
  ["Özellikler", "#features"],
  ["Dersler", "#lessons"],
  ["Videolar", "#video-flow"],
  ["Nasıl Çalışır?", "#how"],
  ["SSS", "#faq"],
];

const stats = [
  ["40 soru", "Günlük hedefini takip et.", Target],
  ["%80 altı", "Zayıf konularını otomatik gör.", BarChart3],
  ["7 gün", "Günlük serini koru.", Flame],
  ["Derslit", "Ne çalışacağını sana önerir.", Bot],
];

const features = [
  ["Konu takibi", "8. sınıf LGS konularını adım adım tamamla.", BookOpen],
  ["Mini testler", "Kısa ve konuya bağlı testlerle hızlı kontrol yap.", Target],
  ["Yanlış analizi", "Yanlışlarını tekrar planına dönüştür.", BarChart3],
  ["Zayıf konu tespiti", "Başarı oranı düşük konuları önceliklendir.", ShieldCheck],
  ["Derslit önerileri", "Bugün ne çalışacağını net bir öneriyle gör.", Bot],
  ["Seri ve XP", "Çalışma temposunu oyunlaştırılmış hedeflerle koru.", Zap],
  ["Video dersler", "Konuyu izle, ardından mini test çöz.", Video],
  ["Haftalık rapor", "Gelişimini sade kartlarla takip et.", NotebookPen],
];

const steps = [
  ["Dersini ve konunu seç.", "Türkçe, Matematik, Fen ve diğer LGS derslerinden odak konunu belirle."],
  ["Mini test çöz ve sonucunu gör.", "Kısa testlerle konuyu gerçekten anlayıp anlamadığını ölç."],
  ["Derslit sana öneri versin.", "Yanlışlarına göre sıradaki en mantıklı çalışma adımını gör."],
];

const lessonCards = [
  ["Türkçe", "Paragraf, sözcükte anlam, fiilde çatı ve dil bilgisi tekrarları.", BookOpen],
  ["Matematik", "Çarpanlar, üslü ifadeler, problemler ve yeni nesil sorular.", Target],
  ["Fen Bilimleri", "DNA, basınç, madde, enerji ve deney yorumlama.", Sparkles],
  ["T.C. İnkılap", "Kronoloji, kavram, neden-sonuç ve LGS yorum soruları.", Trophy],
  ["İngilizce", "Kelime, okuma, diyalog ve ünite tekrarları.", UserRound],
];

const faqs = [
  ["KonuKazan kimler için?", "Özellikle 8. sınıf LGS hazırlığı yapan öğrenciler için tasarlandı."],
  ["Ücretsiz kullanılabilir mi?", "Temel konu takibi, test ve profil akışları ücretsiz başlayacak şekilde kurgulandı."],
  ["Hangi dersler var?", "Türkçe, Matematik, Fen Bilimleri, T.C. İnkılap Tarihi ve İngilizce ana dersleri desteklenir."],
  ["Yanlış analizi nasıl çalışır?", "Test sonrası yanlış yaptığın konular belirlenir ve tekrar/test önerilerine bağlanır."],
  ["Derslit nedir?", "Derslit, zayıf konularına göre bugün ne çalışacağını söyleyen akıllı öneri alanıdır."],
  ["Mobilde çalışıyor mu?", "Evet. Landing ve uygulama ekranları mobil kullanım için responsive tasarlanır."],
];

export function Landing({ game }) {
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const levelInfo = game?.levelInfo || { current: 180, needed: 250, level: 2 };
  const state = game?.state || { streak: 3, hearts: 5, coins: 120, xp: 1240 };

  function go(path) {
    setMenuOpen(false);
    navigate(path);
  }

  function scrollTo(target) {
    setMenuOpen(false);
    const element = document.querySelector(target);
    element?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  return (
    <main className="kk-premium-landing page-enter min-h-dvh overflow-hidden text-white" id="hero">
      <BackgroundGlow />
      <LandingNavbar menuOpen={menuOpen} setMenuOpen={setMenuOpen} go={go} scrollTo={scrollTo} navigate={navigate} />

      <section className="kk-premium-hero mx-auto grid max-w-7xl items-center gap-10 px-5 pb-12 pt-10 lg:grid-cols-[minmax(0,1fr)_minmax(420px,0.86fr)] lg:pb-20 lg:pt-16">
        <div className="kk-premium-hero-copy">
          <div className="kk-premium-badge">
            <Sparkles size={16} />
            8. sınıf öğrencileri için akıllı LGS platformu
          </div>
          <h1>KonuKazan ile LGS yolculuğunu akıllıca yönet.</h1>
          <p>
            KonuKazan; konu anlatımı, mini testler, yanlış analizi, günlük seri, XP sistemi ve Derslit önerileriyle LGS hazırlığını daha düzenli ve motive edici hale getirir.
          </p>
          <div className="kk-premium-actions">
            <LandingHeroAuthActions navigate={navigate} />
            <button type="button" onClick={() => scrollTo("#how")} className="kk-premium-outline button-pop">
              Nasıl Çalışır?
              <ArrowRight size={18} />
            </button>
          </div>
        </div>

        <HeroPreview state={state} levelInfo={levelInfo} />
      </section>

      <section className="kk-premium-stats mx-auto grid max-w-7xl gap-4 px-5">
        {stats.map(([value, detail, Icon]) => (
          <article key={value} className="kk-premium-stat-card">
            <Icon size={22} />
            <strong>{value}</strong>
            <span>{detail}</span>
          </article>
        ))}
      </section>

      <section id="features" className="kk-premium-section mx-auto max-w-7xl px-5 py-16">
        <SectionHeader eyebrow="Özellikler" title="LGS hazırlığını daha akıllı hale getir." subtitle="KonuKazan sadece test çözdürmez; yanlışlarını analiz eder, eksik konularını bulur ve sana çalışma yolu gösterir." />
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {features.map(([title, detail, Icon]) => (
            <article key={title} className="kk-premium-feature-card button-pop">
              <div><Icon size={22} /></div>
              <h3>{title}</h3>
              <p>{detail}</p>
            </article>
          ))}
        </div>
      </section>

      <section id="how" className="kk-premium-section mx-auto max-w-7xl px-5 py-16">
        <SectionHeader eyebrow="Nasıl çalışır?" title="Üç adımda net çalışma rotası." subtitle="KonuKazan her gün ne yapacağını sadeleştirir: konu seç, test çöz, eksiklerini gör." />
        <div className="kk-premium-steps mt-8">
          {steps.map(([title, detail], index) => (
            <article key={title} className="kk-premium-step-card">
              <span>{index + 1}</span>
              <h3>{title}</h3>
              <p>{detail}</p>
            </article>
          ))}
        </div>
      </section>

      <section id="lessons" className="kk-premium-section mx-auto max-w-7xl px-5 py-16">
        <SectionHeader eyebrow="Dersler" title="Ana LGS dersleri tek öğrenme rotasında." subtitle="Her ders; konu anlatımı, mini test, video çalışma ve yanlış analiziyle desteklenir." />
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {lessonCards.map(([title, detail, Icon]) => (
            <article key={title} className="kk-premium-lesson-card">
              <Icon size={24} />
              <h3>{title}</h3>
              <p>{detail}</p>
              <button type="button" onClick={() => navigate("/app/path")}>Derse Git</button>
            </article>
          ))}
        </div>
      </section>

      <section className="kk-premium-section mx-auto max-w-7xl px-5 py-16">
        <div className="kk-premium-derslit">
          <div>
            <div className="kk-premium-badge"><Bot size={16} /> Derslit öneriyor</div>
            <h2>Derslit sana bugün ne çalışacağını söyler.</h2>
            <p>Yanlışlarına, zayıf konularına ve günlük hedeflerine göre sana en mantıklı çalışma adımını önerir.</p>
            <PrimaryButton onClick={() => navigate("/app/coach")} className="mt-6">Derslit’i dene</PrimaryButton>
          </div>
          <div className="kk-premium-message-card">
            <span>Bugünkü öneri</span>
            <strong>Fen Bilimleri’nde DNA ve Genetik Kod konusunu tekrar et.</strong>
            <p>Son testte bu konuda başarı oranın %62. Önce 6 dakikalık tekrar, sonra 10 soruluk mini test önerilir.</p>
          </div>
        </div>
      </section>

      <section id="video-flow" className="kk-premium-section mx-auto max-w-7xl px-5 py-16">
        <div className="kk-premium-flow">
          <SectionHeader eyebrow="Video + test akışı" title="İzle, çöz, gelişimini gör." subtitle="Video dersi izle, mini test çöz, yanlışlarını incele ve dashboard’da ilerlemeni takip et." />
          <div className="kk-premium-flow-grid">
            {["Video dersi izle", "Mini test çöz", "Yanlışlarını incele", "Dashboard’da takip et"].map((item, index) => (
              <div key={item}>
                <span>{index + 1}</span>
                <strong>{item}</strong>
              </div>
            ))}
          </div>
          <button type="button" onClick={() => navigate("/app/videos")} className="kk-premium-outline button-pop mt-6">
            Video Dersleri Aç
            <PlayCircle size={18} />
          </button>
        </div>
      </section>

      <section id="faq" className="kk-premium-section mx-auto max-w-7xl px-5 py-16">
        <SectionHeader eyebrow="SSS" title="Kısa ve net cevaplar." subtitle="KonuKazan’ın kimler için olduğu ve nasıl çalıştığı hakkında temel bilgiler." />
        <div className="mt-8 grid gap-4 md:grid-cols-2">
          {faqs.map(([question, answer]) => (
            <article key={question} className="kk-premium-faq-card">
              <HelpCircle size={20} />
              <h3>{question}</h3>
              <p>{answer}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 py-12">
        <div className="kk-premium-cta">
          <h2>Eksiklerini gör, test çöz, konularını kazan.</h2>
          <p>Bugün ilk rotanı başlat ve LGS hazırlığını daha görünür hale getir.</p>
          <LandingBottomAuthActions navigate={navigate} />
        </div>
      </section>

      <footer className="kk-premium-footer mx-auto flex max-w-7xl flex-col gap-5 px-5 pb-8 pt-4 md:flex-row md:items-center md:justify-between">
        <div>
          <Logo />
          <p>Konu takibi, mini testler, yanlış analizi ve Derslit önerileriyle modern LGS hazırlığı.</p>
        </div>
        <nav>
          {["Ana Sayfa", "Dersler", "Testler", "Videolar", "Gizlilik", "İletişim"].map((item) => <span key={item}>{item}</span>)}
        </nav>
        <small>© 2026 KonuKazan</small>
      </footer>
    </main>
  );
}

function BackgroundGlow() {
  return (
    <div className="kk-premium-bg" aria-hidden="true">
      <div className="kk-premium-orb kk-premium-orb-one" />
      <div className="kk-premium-orb kk-premium-orb-two" />
      <div className="kk-premium-orb kk-premium-orb-three" />
    </div>
  );
}

function LandingNavbar({ menuOpen, setMenuOpen, go, scrollTo, navigate }) {
  return (
    <nav className="kk-premium-nav sticky top-0 z-40">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-4">
        <Logo />
        <div className="kk-premium-nav-links">
          {navItems.map(([label, target]) => (
            <button key={label} type="button" onClick={() => scrollTo(target)}>{label}</button>
          ))}
        </div>
        <div className="kk-premium-nav-actions">
          <button type="button" onClick={() => setMenuOpen((value) => !value)} aria-label="Menüyü aç" aria-expanded={menuOpen} className="kk-premium-menu-button">
            {menuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
          <PublicAuthHeaderActions navigate={navigate} />
        </div>
      </div>
      {menuOpen ? (
        <div className="kk-premium-mobile-menu">
          {navItems.map(([label, target]) => <button key={label} type="button" onClick={() => scrollTo(target)}>{label}</button>)}
          <PublicAuthMenuActions go={go} />
        </div>
      ) : null}
    </nav>
  );
}

function PublicAuthHeaderActions({ navigate }) {
  if (!clerkAuthReady) {
    return hasAuthSession() ? (
      <PrimaryButton onClick={() => navigate("/app/dashboard")} className="min-h-10 px-4">Dashboard’a Git</PrimaryButton>
    ) : (
      <>
        <GhostButton onClick={() => navigate("/sign-in")} className="hidden min-h-10 px-4 sm:inline-flex">Giriş Yap</GhostButton>
        <PrimaryButton onClick={() => navigate("/sign-up")} className="min-h-10 px-4">Başla</PrimaryButton>
      </>
    );
  }

  return (
    <>
      <ClerkLoading><span className="hidden h-10 w-28 rounded-2xl bg-white/10 sm:inline-block" /></ClerkLoading>
      <ClerkLoaded>
        <SignedOut>
          <GhostButton onClick={() => navigate("/sign-in")} className="hidden min-h-10 px-4 sm:inline-flex">Giriş Yap</GhostButton>
          <PrimaryButton onClick={() => navigate("/sign-up")} className="min-h-10 px-4">Başla</PrimaryButton>
        </SignedOut>
        <SignedIn>
          <PrimaryButton onClick={() => navigate("/app/dashboard")} className="min-h-10 px-4">Dashboard’a Git</PrimaryButton>
          <UserButton afterSignOutUrl="/" />
        </SignedIn>
      </ClerkLoaded>
    </>
  );
}

function PublicAuthMenuActions({ go }) {
  if (!clerkAuthReady) {
    return hasAuthSession() ? <button type="button" onClick={() => go("/app/dashboard")}>Dashboard’a Git</button> : <button type="button" onClick={() => go("/sign-in")}>Giriş Yap</button>;
  }
  return (
    <>
      <ClerkLoading><button type="button" disabled>Yükleniyor</button></ClerkLoading>
      <ClerkLoaded>
        <SignedOut>
          <button type="button" onClick={() => go("/sign-in")}>Giriş Yap</button>
          <button type="button" onClick={() => go("/sign-up")}>Ücretsiz Başla</button>
        </SignedOut>
        <SignedIn>
          <button type="button" onClick={() => go("/app/dashboard")}>Dashboard’a Git</button>
        </SignedIn>
      </ClerkLoaded>
    </>
  );
}

function LandingHeroAuthActions({ navigate }) {
  const signedInFallback = !clerkAuthReady && hasAuthSession();
  if (signedInFallback) return <PrimaryButton onClick={() => navigate("/app/dashboard")} icon={ArrowRight}>Dashboard’a Git</PrimaryButton>;
  return (
    <>
      {clerkAuthReady ? <ClerkLoading><span className="h-12 w-36 rounded-2xl bg-white/10" /></ClerkLoading> : null}
      {clerkAuthReady ? (
        <ClerkLoaded>
          <SignedIn><PrimaryButton onClick={() => navigate("/app/dashboard")} icon={ArrowRight}>Dashboard’a Git</PrimaryButton></SignedIn>
          <SignedOut><SignedOutHeroActions navigate={navigate} /></SignedOut>
        </ClerkLoaded>
      ) : <SignedOutHeroActions navigate={navigate} />}
    </>
  );
}

function SignedOutHeroActions({ navigate }) {
  return (
    <>
      <PrimaryButton onClick={() => navigate("/sign-up")} icon={ArrowRight}>Ücretsiz Başla</PrimaryButton>
      <button type="button" onClick={() => navigate("/app/dashboard")} className="kk-premium-outline button-pop">Dashboard’u Gör</button>
    </>
  );
}

function LandingBottomAuthActions({ navigate }) {
  const appButton = <PrimaryButton onClick={() => navigate("/app/dashboard")} className="bg-white text-blue-700 hover:bg-white">Dashboard’a Git</PrimaryButton>;
  const authButtons = (
    <>
      <PrimaryButton onClick={() => navigate("/sign-up")} className="bg-white text-blue-700 hover:bg-white">Ücretsiz Başla</PrimaryButton>
      <GhostButton onClick={() => navigate("/sign-in")} className="border-white/20 bg-white/10 text-white hover:bg-white/18">Giriş Yap</GhostButton>
    </>
  );
  if (!clerkAuthReady) return hasAuthSession() ? appButton : authButtons;
  return (
    <>
      <ClerkLoading><span className="h-12 w-36 rounded-2xl bg-white/20" /></ClerkLoading>
      <ClerkLoaded>
        <SignedIn>{appButton}</SignedIn>
        <SignedOut>{authButtons}</SignedOut>
      </ClerkLoaded>
    </>
  );
}

function HeroPreview({ state, levelInfo }) {
  return (
    <div className="kk-premium-preview">
      <div className="kk-premium-preview-shell">
        <div className="kk-premium-preview-top">
          <div>
            <span>Bugünkü hedef</span>
            <strong>18/40 soru</strong>
          </div>
          <div>
            <span>Başarı</span>
            <strong>%78</strong>
          </div>
        </div>
        <div className="kk-premium-preview-main">
          <div>
            <img src={brandConfig.profileImage} alt="KonuKazan koçu" />
            <div>
              <span>Derslit öneriyor</span>
              <strong>Bugün 15 Matematik sorusu çöz.</strong>
              <p>Zayıf konu: Fiilde Çatı</p>
            </div>
          </div>
          <XPBar xp={state.xp || 1240} levelInfo={levelInfo} />
        </div>
        <div className="kk-premium-preview-grid">
          <PreviewMiniCard label="Günlük seri" value={`${state.streak || 3} gün`} icon={Flame} />
          <PreviewMiniCard label="XP" value={state.xp || 1240} icon={Zap} />
          <PreviewMiniCard label="Mini test" value="10 soru" icon={Target} />
          <PreviewMiniCard label="Video" value="İzle + çöz" icon={PlayCircle} />
        </div>
      </div>
    </div>
  );
}

function PreviewMiniCard({ label, value, icon: Icon }) {
  return (
    <div className="kk-premium-preview-mini">
      <Icon size={18} />
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}

function SectionHeader({ eyebrow, title, subtitle }) {
  return (
    <div className="kk-premium-section-header">
      <p>{eyebrow}</p>
      <h2>{title}</h2>
      <span>{subtitle}</span>
    </div>
  );
}
