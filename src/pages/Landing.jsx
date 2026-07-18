import {
  ArrowRight,
  BarChart3,
  BookOpen,
  Bot,
  CheckCircle2,
  ChevronDown,
  Flame,
  Menu,
  Sparkles,
  Target,
  Trophy,
  UserRound,
  Video,
  X,
} from "lucide-react";
import { ClerkLoaded, ClerkLoading, SignedIn, SignedOut, UserButton } from "@clerk/clerk-react";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { GhostButton, PrimaryButton } from "../components/ui/Buttons";
import { Logo } from "../components/ui/Logo";
import { clerkAuthReady, hasAuthSession } from "../lib/supabaseAuth";

const navItems = [
  { label: "Ana Sayfa", target: "#hero" },
  { label: "Hakkında", path: "/hakkinda", featured: true },
  { label: "Bloglar", path: "/bloglar" },
  { label: "İletişim", target: "#contact" },
];

const editorialStats = [
  ["5", "ana LGS dersi"],
  ["40+", "odaklı konu ve test akışı"],
  ["1", "sade çalışma rotası"],
];

const features = [
  ["Konu anlatımları", "8. sınıf kazanımlarını kısa, odaklı ve okunabilir anlatımlarla tekrar et.", BookOpen],
  ["Mini testler", "Konu bitince hemen ölç; sonucu beklemeden eksiklerini gör.", Target],
  ["Yanlış analizi", "Yanlışların konu ve ders bazında ayrılır, tekrar planına dönüşür.", BarChart3],
  ["Derslit önerileri", "Bugün hangi derse odaklanacağını veriye göre önerir.", Bot],
  ["Günlük seri & XP", "Çalışma emeğin seriye, XP'ye ve ilerleme kartlarına yansır.", Flame],
  ["Video + ilerleme", "Konu videosunu izle, bağlı testi çöz, gelişimini grafiklerle takip et.", Video],
];

const steps = [
  ["Konunu seç", "Bugün çalışacağın dersi ve konuyu belirle."],
  ["Kısa anlatımı öğren", "Önce ana fikri toparla, sonra soruya geç."],
  ["Mini testi çöz", "Konuya bağlı sorularla seviyeni ölç."],
  ["Eksiklerini kapat", "Derslit önerisiyle yanlışlarını tekrar planına bağla."],
];

const lessonCards = [
  ["Türkçe", "Paragraf, sözcükte anlam, fiilimsi, cümle türleri ve dil bilgisi.", BookOpen],
  ["Matematik", "Çarpanlar, üslü ifadeler, problemler, denklemler ve geometri.", Target],
  ["Fen Bilimleri", "Mevsimler, DNA, basınç, madde, basit makineler ve elektrik.", Sparkles],
  ["T.C. İnkılap", "Kronoloji, kavram, neden-sonuç ve yorum odaklı tekrar.", Trophy],
  ["İngilizce", "Ünite kelimeleri, diyalog, okuma ve anlam soruları.", UserRound],
];

const faqs = [
  ["KonuKazan kimler için uygundur?", "Özellikle 8. sınıf LGS hazırlığı yapan öğrenciler ve süreci takip etmek isteyen veliler için tasarlandı."],
  ["Hangi dersler mevcut?", "Türkçe, Matematik, Fen Bilimleri, T.C. İnkılap Tarihi ve İngilizce ana dersleri desteklenir."],
  ["Derslit nasıl çalışır?", "Çözdüğün testler, yanlışların ve zayıf konuların üzerinden bugünkü en mantıklı çalışma adımını önerir."],
  ["Mini testler nasıl kullanılır?", "Her konu sonrasında kısa test çözerek başarı oranını ve yanlış konu dağılımını görebilirsin."],
  ["Günlük seri sistemi nedir?", "Her gün küçük bir hedefi tamamlamanı görünür kılar; çalışmayı alışkanlığa çevirir."],
];

export function Landing() {
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  function go(path) {
    setMenuOpen(false);
    navigate(path);
  }

  function scrollTo(target) {
    setMenuOpen(false);
    document.querySelector(target)?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  return (
    <main className="kk-editorial-landing page-enter min-h-dvh overflow-hidden" id="hero">
      <LandingNavbar menuOpen={menuOpen} setMenuOpen={setMenuOpen} go={go} scrollTo={scrollTo} navigate={navigate} />

      <section className="kk-editorial-hero kk-editorial-centered-hero mx-auto px-5">
        <div className="kk-editorial-hero-copy">
          <div className="kk-editorial-kicker">
            <Sparkles size={16} />
            8. sınıf öğrencileri için sakin LGS çalışma alanı
          </div>
          <h1>
            LGS çalışmasını
            <em>daha sakin yönet.</em>
          </h1>
          <p>
            KonuKazan, YLCK Labs tarafından geliştirilen; konu takibi, mini test, yanlış analizi
            ve günlük çalışma rotasını tek yerde toplayan modern bir LGS platformudur.
          </p>
          <div className="kk-editorial-actions">
            <LandingHeroPrimaryAction navigate={navigate} />
            <button type="button" onClick={() => scrollTo("#features")} className="kk-editorial-outline">
              Platformu İncele
              <ArrowRight size={18} />
            </button>
          </div>
          <button type="button" onClick={() => scrollTo("#features")} className="kk-editorial-scroll-hint" aria-label="Özellikler bölümüne kaydır">
            <span>SCROLL</span>
            <i />
          </button>
        </div>
      </section>

      <section className="kk-editorial-stats-strip" aria-label="KonuKazan özet istatistikleri">
        {editorialStats.map(([value, detail]) => (
          <article key={value}>
            <strong>{value}</strong>
            <span>{detail}</span>
          </article>
        ))}
      </section>

      <section aria-label="LGS dersleri" className="mx-auto max-w-7xl px-5 pb-2 pt-3">
        <div className="flex flex-wrap items-center justify-center gap-2.5">
          {lessonCards.map(([title, , Icon]) => (
            <button
              key={title}
              type="button"
              onClick={() => navigate("/app/path")}
              className="inline-flex items-center gap-2 rounded-full border border-indigo-100 bg-white/70 px-4 py-2 text-sm font-bold text-slate-700 shadow-sm backdrop-blur transition hover:-translate-y-0.5 hover:border-indigo-300 hover:text-indigo-700"
            >
              <Icon size={16} className="text-indigo-600" /> {title}
            </button>
          ))}
        </div>
      </section>

      <section id="features" className="kk-editorial-section mx-auto max-w-7xl px-5 py-20">
        <SectionHeader eyebrow="Özellikler" title="LGS hazırlığını daha düzenli hale getiren araçlar" subtitle="Her özellik tek bir amaca hizmet eder: öğrencinin bugün ne çalışacağını netleştirmek ve gelişimini görünür kılmak." />
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {features.map(([title, detail, Icon]) => (
            <article key={title} className="kk-editorial-feature-card">
              <Icon size={21} />
              <h3>{title}</h3>
              <p>{detail}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="kk-editorial-dark">
        <div className="mx-auto grid max-w-7xl gap-8 px-5 py-20 lg:grid-cols-[minmax(0,0.95fr)_minmax(360px,0.82fr)]">
          <div>
            <div className="kk-editorial-dark-kicker"><Bot size={16} /> Derslit akıllı öneri</div>
            <h2>Sen ilerle, Derslit doğru yönü göstersin.</h2>
            <p>
              Çözdüğün testler, tekrarların ve eksik konuların analiz edilerek sana daha anlamlı bir çalışma önerisi sunulur.
              Böylece bir sonraki adımı tahmin etmek yerine net bir rotayla ilerlersin.
            </p>
          </div>
          <div className="kk-editorial-insight-grid">
            <article>
              <span>Çalışma akışı</span>
              {["Konu tekrar edildi", "Mini test çözüldü", "Yanlış analiz edildi", "Öneri üretildi"].map((item) => (
                <div key={item}><CheckCircle2 size={18} /> {item}</div>
              ))}
            </article>
            <article>
              <span>Bugünkü öneri</span>
              <strong>Matematikte problem sorularına odaklan.</strong>
              <p>Son sonuçlarına göre 20 soru ve kısa bir tekrar bugün en iyi hamle.</p>
              <button type="button" onClick={() => navigate("/app/coach")}>Derslit’e Git</button>
            </article>
          </div>
        </div>
      </section>

      <section id="how" className="kk-editorial-section mx-auto max-w-7xl px-5 py-20">
        <SectionHeader eyebrow="Nasıl çalışır?" title="Dört adımda sakin bir çalışma rotası" subtitle="KonuKazan, çok özellik göstermeye değil, öğrencinin bugün ne yapacağını sadeleştirmeye odaklanır." />
        <div className="kk-editorial-steps mt-10">
          {steps.map(([title, detail], index) => (
            <article key={title}>
              <span>{String(index + 1).padStart(2, "0")}</span>
              <h3>{title}</h3>
              <p>{detail}</p>
            </article>
          ))}
        </div>
      </section>

      <section id="faq" className="kk-editorial-section mx-auto max-w-7xl px-5 py-20">
        <SectionHeader eyebrow="SSS" title="Kısa ve net cevaplar" subtitle="KonuKazan’ın kimler için olduğu ve nasıl çalıştığı hakkında temel bilgiler." />
        <div className="kk-editorial-faq mt-10">
          {faqs.map(([question, answer], index) => (
            <details key={question} open={index === 0}>
              <summary>
                <span>{question}</span>
                <ChevronDown size={18} />
              </summary>
              <p>{answer}</p>
            </details>
          ))}
        </div>
      </section>

      <section id="contact" className="mx-auto max-w-7xl px-5 py-14">
        <div className="kk-editorial-cta">
          <p>Uygulamaya geçiş</p>
          <h2>KonuKazan’ı denemek istersen hesabınla devam edebilirsin.</h2>
          <LandingBottomAuthActions navigate={navigate} />
        </div>
      </section>

      <footer className="kk-editorial-footer mx-auto flex max-w-7xl flex-col gap-5 px-5 pb-10 pt-6 md:flex-row md:items-center md:justify-between">
        <div>
          <Logo />
          <p>Konu takibi, mini testler, yanlış analizi ve Derslit önerileriyle modern LGS hazırlığı.</p>
        </div>
        <nav>
          <button type="button" onClick={() => scrollTo("#hero")}>Ana Sayfa</button>
          <button type="button" onClick={() => navigate("/hakkinda")}>Hakkında</button>
          <button type="button" onClick={() => navigate("/bloglar")}>Bloglar</button>
          <button type="button" onClick={() => scrollTo("#contact")}>İletişim</button>
        </nav>
        <small>KonuKazan © 2026 — YLCK Labs</small>
      </footer>
    </main>
  );
}

function LandingNavbar({ menuOpen, setMenuOpen, go, scrollTo, navigate }) {
  return (
    <nav className="kk-editorial-nav sticky top-0 z-40">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-4">
        <Logo />
        <div className="kk-editorial-nav-links">
          {navItems.map((item) => (
            <button
              key={item.label}
              type="button"
              className={item.featured ? "is-featured" : ""}
              onClick={() => item.path ? go(item.path) : scrollTo(item.target)}
            >
              {item.label}
            </button>
          ))}
        </div>
        <div className="kk-editorial-nav-actions">
          <button
            type="button"
            onClick={() => setMenuOpen((value) => !value)}
            aria-label={menuOpen ? "Menüyü kapat" : "Menüyü aç"}
            aria-expanded={menuOpen}
            className="kk-editorial-menu-button"
          >
            {menuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
          <PublicAuthHeaderActions navigate={navigate} />
        </div>
      </div>
      {menuOpen ? (
        <div className="kk-editorial-mobile-menu">
          {navItems.map((item) => (
            <button
              key={item.label}
              type="button"
              className={item.featured ? "is-featured" : ""}
              onClick={() => item.path ? go(item.path) : scrollTo(item.target)}
            >
              {item.label}
            </button>
          ))}
          <PublicAuthMenuActions go={go} />
        </div>
      ) : null}
    </nav>
  );
}

function PublicAuthHeaderActions({ navigate }) {
  if (!clerkAuthReady) {
    return hasAuthSession() ? (
      <PrimaryButton onClick={() => navigate("/app/dashboard")} className="min-h-10 px-4">
        <span className="sm:hidden">Panele Git</span>
        <span className="hidden sm:inline">Dashboard’a Git</span>
      </PrimaryButton>
    ) : (
      <button type="button" onClick={() => navigate("/sign-in")} className="kk-auth-subtle-link">Giriş</button>
    );
  }

  return (
    <>
      <ClerkLoading><span className="hidden h-10 w-28 rounded-2xl bg-neutral-200 sm:inline-block" /></ClerkLoading>
      <ClerkLoaded>
        <SignedOut>
          <button type="button" onClick={() => navigate("/sign-in")} className="kk-auth-subtle-link">Giriş</button>
        </SignedOut>
        <SignedIn>
          <PrimaryButton onClick={() => navigate("/app/dashboard")} className="min-h-10 px-4">
            <span className="sm:hidden">Panele Git</span>
            <span className="hidden sm:inline">Dashboard’a Git</span>
          </PrimaryButton>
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

function LandingBottomAuthActions({ navigate }) {
  const appButton = <PrimaryButton onClick={() => navigate("/app/dashboard")} className="bg-indigo-600 text-white hover:bg-indigo-700">Dashboard’a Git</PrimaryButton>;
  const authButtons = (
    <>
      <PrimaryButton onClick={() => navigate("/sign-up")} className="bg-indigo-600 text-white hover:bg-indigo-700">Ücretsiz Başla</PrimaryButton>
      <GhostButton onClick={() => navigate("/sign-in")} className="border-indigo-200 bg-transparent text-slate-900 hover:bg-white">Giriş Yap</GhostButton>
    </>
  );
  if (!clerkAuthReady) return hasAuthSession() ? appButton : authButtons;
  return (
    <>
      <ClerkLoading><span className="h-12 w-36 rounded-2xl bg-neutral-200" /></ClerkLoading>
      <ClerkLoaded>
        <SignedIn>{appButton}</SignedIn>
        <SignedOut>{authButtons}</SignedOut>
      </ClerkLoaded>
    </>
  );
}

function LandingHeroPrimaryAction({ navigate }) {
  const dashboardButton = (
    <button type="button" onClick={() => navigate("/app/dashboard")} className="kk-editorial-story-button">
      Dashboard’a Git
      <ArrowRight size={18} />
    </button>
  );
  const signUpButton = (
    <button type="button" onClick={() => navigate("/sign-up")} className="kk-editorial-story-button">
      Ücretsiz Başla
      <ArrowRight size={18} />
    </button>
  );

  if (!clerkAuthReady) return hasAuthSession() ? dashboardButton : signUpButton;

  return (
    <>
      <ClerkLoading><span className="kk-editorial-action-skeleton" aria-hidden="true" /></ClerkLoading>
      <ClerkLoaded>
        <SignedIn>{dashboardButton}</SignedIn>
        <SignedOut>{signUpButton}</SignedOut>
      </ClerkLoaded>
    </>
  );
}

function SectionHeader({ eyebrow, title, subtitle }) {
  return (
    <div className="kk-editorial-section-header">
      <p>{eyebrow}</p>
      <h2>{title}</h2>
      <span>{subtitle}</span>
    </div>
  );
}
