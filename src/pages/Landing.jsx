import {
  ArrowRight,
  BarChart3,
  BookOpen,
  Bot,
  CheckCircle2,
  ChevronDown,
  Flame,
  Menu,
  NotebookPen,
  PlayCircle,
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
  { label: "Ana Sayfa", target: "#hero" },
  { label: "Hakkında", path: "/hakkinda", featured: true },
  { label: "Bloglar", path: "/bloglar" },
  { label: "İletişim", target: "#contact" },
];

const trustItems = [
  ["5 ana ders", "Türkçe, Matematik, Fen, İnkılap ve İngilizce."],
  ["Konu + test + analiz", "Çalışma akışı tek yerde düzenlenir."],
  ["Günlük hedef", "Her girişte ne yapacağını net gör."],
  ["Derslit önerisi", "Eksiklerine göre sonraki adımı belirle."],
];

const features = [
  ["Konu anlatımları", "8. sınıf kazanımlarını kısa, odaklı ve okunabilir anlatımlarla tekrar et.", BookOpen],
  ["Mini testler", "Konu bitince hemen ölç; sonucu beklemeden eksiklerini gör.", Target],
  ["Yanlış analizi", "Yanlışların konu ve ders bazında ayrılır, tekrar planına dönüşür.", BarChart3],
  ["Günlük seri", "Düzenli çalışmayı görünür hale getiren sakin bir motivasyon sistemi.", Flame],
  ["XP sistemi", "Çalışma emeğin profile, lige ve ilerleme kartlarına yansır.", Zap],
  ["Derslit önerileri", "Bugün hangi derse odaklanacağını veriye göre önerir.", Bot],
  ["Video destek", "Konu videosunu izle, ardından bağlı mini testi çöz.", Video],
  ["İlerleme takibi", "Haftalık performansını sade grafikler ve kartlarla takip et.", NotebookPen],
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
  ["Video desteği nasıl kullanılır?", "Video dersleri ilgili konu ve mini testlerle eşleşir; izledikten sonra doğrudan test çözebilirsin."],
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
    document.querySelector(target)?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  return (
    <main className="kk-editorial-landing page-enter min-h-dvh overflow-hidden" id="hero">
      <LandingNavbar menuOpen={menuOpen} setMenuOpen={setMenuOpen} go={go} scrollTo={scrollTo} navigate={navigate} />

      <section className="kk-editorial-hero mx-auto grid max-w-7xl items-end gap-10 px-5 pb-14 pt-14 lg:grid-cols-[minmax(0,1.02fr)_minmax(390px,0.82fr)] lg:pb-20 lg:pt-20">
        <div className="kk-editorial-hero-copy">
          <div className="kk-editorial-kicker">
            <Sparkles size={16} />
            8. sınıf öğrencileri için akıllı LGS platformu
          </div>
          <h1>LGS yolculuğunu daha sakin ve akıllı yönet.</h1>
          <p>
            KonuKazan; konu anlatımları, mini testler, yanlış analizi, günlük seri, XP sistemi,
            video desteği ve Derslit önerileriyle hazırlığını daha planlı hale getirir.
          </p>
          <div className="kk-editorial-actions">
            <button type="button" onClick={() => scrollTo("#about")} className="kk-editorial-story-button">
              Hakkında
              <ArrowRight size={18} />
            </button>
            <button type="button" onClick={() => scrollTo("#how")} className="kk-editorial-outline">
              Platformu İncele
              <ArrowRight size={18} />
            </button>
          </div>
        </div>

        <HeroPreview state={state} levelInfo={levelInfo} />
      </section>

      <section className="kk-editorial-trust mx-auto grid max-w-7xl px-5">
        {trustItems.map(([value, detail]) => (
          <article key={value}>
            <strong>{value}</strong>
            <span>{detail}</span>
          </article>
        ))}
      </section>

      <AboutSection />

      <section id="features" className="kk-editorial-section mx-auto max-w-7xl px-5 py-20">
        <SectionHeader eyebrow="Özellikler" title="LGS hazırlığını daha düzenli hale getiren araçlar" subtitle="Her özellik tek bir amaca hizmet eder: öğrencinin bugün ne çalışacağını netleştirmek ve gelişimini görünür kılmak." />
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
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

      <section id="lessons" className="kk-editorial-section mx-auto max-w-7xl px-5 py-20">
        <SectionHeader eyebrow="Dersler" title="Ana LGS dersleri tek öğrenme rotasında" subtitle="Her ders; konu anlatımı, mini test, video çalışma ve yanlış analiziyle desteklenir." />
        <div className="mt-10 grid gap-4 md:grid-cols-2 lg:grid-cols-5">
          {lessonCards.map(([title, detail, Icon]) => (
            <article key={title} className="kk-editorial-lesson-card">
              <Icon size={23} />
              <h3>{title}</h3>
              <p>{detail}</p>
              <button type="button" onClick={() => navigate("/app/path")}>İncele</button>
            </article>
          ))}
        </div>
      </section>

      <section id="video-flow" className="kk-editorial-section mx-auto max-w-7xl px-5 py-20">
        <div className="kk-editorial-flow">
          <div>
            <SectionHeader eyebrow="Video + test akışı" title="İzle, çöz, gelişimini gör" subtitle="Video dersleri yalnızca izleme alanı değildir. Her video, ilgili konu ve mini test akışıyla birlikte düşünülür." />
            <button type="button" onClick={() => navigate("/app/videos")} className="kk-editorial-outline mt-8">
              Video Dersleri Aç
              <PlayCircle size={18} />
            </button>
          </div>
          <div className="kk-editorial-flow-list">
            {["Video dersi izle", "Mini test çöz", "Yanlışlarını incele", "Dashboard’da takip et"].map((item, index) => (
              <div key={item}>
                <span>{index + 1}</span>
                <strong>{item}</strong>
              </div>
            ))}
          </div>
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
        <small>KonuKazan © 2026 — Kurucu: Batu Yalçuk</small>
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
          <button type="button" onClick={() => setMenuOpen((value) => !value)} aria-label="Menüyü aç" aria-expanded={menuOpen} className="kk-editorial-menu-button">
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

function AboutSection() {
  const values = [
    ["Öğrenci odaklı", "KonuKazan, çalışma akışını öğrencinin günlük ihtiyacına göre sadeleştirir."],
    ["Sade ve anlaşılır", "Karmaşık ekranlar yerine neye çalışacağını net gösteren bir yapı hedefler."],
    ["Gelişim takibi", "Konu, test, yanlış ve ilerleme verilerini tek çalışma düzeninde toplar."],
    ["Motive edici çalışma", "Günlük hedef, seri ve gelişim hissiyle çalışmayı sürdürülebilir hale getirir."],
  ];

  return (
    <section id="about" className="kk-about-section mx-auto max-w-7xl px-5 py-20">
      <div className="kk-about-shell">
        <div className="kk-about-intro">
          <p className="kk-about-eyebrow">Hakkında</p>
          <h2>KonuKazan’ın Hikayesi</h2>
          <p>
            KonuKazan, LGS öğrencilerinin daha düzenli, daha bilinçli ve daha motive çalışması için geliştirilen
            bir eğitim platformudur.
          </p>
          <p>KonuKazan’ın kurucusu ve geliştiricisi Batu Yalçuk’tur.</p>
        </div>

        <div className="kk-about-founder">
          <div className="kk-founder-mark">
            <UserRound size={24} />
          </div>
          <div>
            <span>Kurucu / geliştirici</span>
            <h3>Ben Batu Yalçuk.</h3>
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
        </div>

        <div className="kk-about-mission-grid">
          <article>
            <span>Amacımız</span>
            <p>KonuKazan’ın amacı, LGS öğrencilerine daha planlı, daha anlaşılır ve daha motive edici bir çalışma deneyimi sunmak.</p>
          </article>
          <article>
            <span>Hedefimiz</span>
            <p>KonuKazan’ı öğrencilerin her gün girip gelişimini takip ettiği, konu eksiklerini gördüğü ve çalışmaya motive olduğu güçlü bir eğitim platformuna dönüştürmek.</p>
          </article>
        </div>

        <div className="kk-about-values">
          {values.map(([title, detail]) => (
            <article key={title}>
              <CheckCircle2 size={18} />
              <h3>{title}</h3>
              <p>{detail}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

function PublicAuthHeaderActions({ navigate }) {
  if (!clerkAuthReady) {
    return hasAuthSession() ? (
      <PrimaryButton onClick={() => navigate("/app/dashboard")} className="min-h-10 px-4">Dashboard’a Git</PrimaryButton>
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

function LandingBottomAuthActions({ navigate }) {
  const appButton = <PrimaryButton onClick={() => navigate("/app/dashboard")} className="bg-neutral-950 text-white hover:bg-neutral-800">Dashboard’a Git</PrimaryButton>;
  const authButtons = (
    <>
      <PrimaryButton onClick={() => navigate("/sign-up")} className="bg-neutral-950 text-white hover:bg-neutral-800">Ücretsiz Başla</PrimaryButton>
      <GhostButton onClick={() => navigate("/sign-in")} className="border-neutral-300 bg-transparent text-neutral-900 hover:bg-white">Giriş Yap</GhostButton>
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

function HeroPreview({ state, levelInfo }) {
  return (
    <div className="kk-editorial-preview" aria-label="KonuKazan ürün önizlemesi">
      <div className="kk-editorial-preview-top">
        <span>Öğrenci paneli</span>
        <strong>Bugünkü plan hazır</strong>
      </div>
      <div className="kk-editorial-plan-card">
        <img src={brandConfig.brandImage || brandConfig.profileImage || brandConfig.appIcon} alt="KonuKazan marka görseli" />
        <div>
          <span>Derslit öneriyor</span>
          <strong>Bugün 15 Matematik sorusu çöz.</strong>
          <p>Zayıf konu: yeni nesil problem soruları</p>
        </div>
      </div>
      <div className="kk-editorial-preview-grid">
        <PreviewMiniCard label="Günlük hedef" value="18/40" icon={Target} />
        <PreviewMiniCard label="Seri" value={`${state.streak || 3} gün`} icon={Flame} />
        <PreviewMiniCard label="XP" value={state.xp || 1240} icon={Zap} />
        <PreviewMiniCard label="Video" value="İzle + çöz" icon={Video} />
      </div>
      <div className="kk-editorial-progress">
        <span>Seviye ilerlemesi</span>
        <XPBar xp={state.xp || 1240} levelInfo={levelInfo} />
      </div>
    </div>
  );
}

function PreviewMiniCard({ label, value, icon: Icon }) {
  return (
    <div>
      <Icon size={18} />
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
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
