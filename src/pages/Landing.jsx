import {
  ArrowRight,
  Award,
  BarChart3,
  BookOpen,
  Bot,
  CheckCircle2,
  Flame,
  Menu,
  NotebookPen,
  Sparkles,
  Target,
  Trophy,
  X,
  Zap,
} from "lucide-react";
import { ClerkLoaded, ClerkLoading, SignedIn, SignedOut, UserButton } from "@clerk/clerk-react";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { subjects } from "../data/subjects";
import { GhostButton, PrimaryButton } from "../components/ui/Buttons";
import { Logo } from "../components/ui/Logo";
import { XPBar } from "../components/ui/Counters";
import { brandConfig } from "../config/brand";
import { clerkAuthReady, hasAuthSession } from "../lib/supabaseAuth";

const featureCards = [
  ["Günlük Seri", "Her gün küçük görevlerle çalışma alışkanlığı kur.", Flame],
  ["XP ve Seviye", "Test çözdükçe ilerlemeni görünür hale getir.", Zap],
  ["Konu Yolu", "8. sınıf konularını adım adım tamamla.", BookOpen],
  ["Mini Testler", "Kısa, odaklı ve konuya bağlı testler çöz.", Target],
  ["Yanlış Analizi", "Yanlışlarını tekrar planına dönüştür.", BarChart3],
  ["Derslit", "Takıldığın konuyu kısa ve net açıklayan koç.", Bot],
  ["Notlar", "Kendi notlarını ve tekrar kartlarını oluştur.", NotebookPen],
  ["Lig Sistemi", "Çalışma temposunu oyunlaştırılmış hedeflerle koru.", Trophy],
];

const steps = [
  ["Hesabını oluştur", "Kendi profilinle çalışma verilerini kaydet."],
  ["Dersini seç", "Türkçe, Matematik, Fen ve diğer LGS derslerinden ilerle."],
  ["Konu rotanı tamamla", "Kısa anlatım, mini test ve yanlış avı akışını takip et."],
  ["Mini test çöz", "Konuya bağlı özgün LGS tarzı sorularla pratik yap."],
  ["Yanlışlarını öğren", "Derslit açıklamasıyla eksiklerini kapat ve seviye atla."],
];

const whyCards = [
  ["Günlük küçük görevler", "Uzun ve dağınık çalışma yerine her gün net bir rota."],
  ["LGS tarzı test mantığı", "Konu, kazanım ve zorluk bazlı soru akışı."],
  ["Yanlışlardan öğrenme", "Her hata tekrar planına, benzer soruya ve açıklamaya dönüşür."],
  ["Oyunlaştırılmış motivasyon", "Seri, XP, coin, sandık ve lig sistemiyle tempo korunur."],
  ["Kişisel profil", "İlerleme, doğru oranı ve güçlü/zayıf konular tek yerde."],
  ["Notlar", "Kendi cümlelerinle tekrar yapabileceğin öğrenci defteri."],
];

const trustBullets = [
  "8. sınıf seviyesine uygun yapı",
  "Konu bazlı öğrenme",
  "Yanlış analiziyle tekrar",
  "Her gün küçük ilerleme",
];

export function Landing({ game }) {
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const levelInfo = game?.levelInfo || { current: 180, needed: 250, level: 2 };
  const state = game?.state || { streak: 1, hearts: 5, coins: 120, xp: 180 };

  function go(path) {
    setMenuOpen(false);
    navigate(path);
  }

  return (
    <main className="theme-light page-enter min-h-dvh overflow-hidden bg-[#f8fbff] text-slate-950">
      <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
        <div className="kk-landing-orb absolute -left-28 top-0 h-96 w-96 rounded-full bg-cyan-200/55 blur-3xl" />
        <div className="kk-landing-orb absolute -right-24 top-16 h-[28rem] w-[28rem] rounded-full bg-violet-200/55 blur-3xl" />
        <div className="kk-landing-orb absolute bottom-0 left-1/3 h-96 w-96 rounded-full bg-blue-100/80 blur-3xl" />
      </div>

      <nav className="kk-public-header kk-landing-nav sticky top-0 z-40 border-b border-white/50 bg-white/70 backdrop-blur-2xl">
        <div className="kk-public-header-inner relative mx-auto flex max-w-7xl items-center justify-between px-5 py-4">
          <div className="kk-public-logo">
            <Logo />
          </div>
          <div className="kk-public-actions flex items-center gap-2">
            <button
              type="button"
              onClick={() => setMenuOpen((value) => !value)}
              aria-label="Menu"
              aria-expanded={menuOpen}
              className="kk-public-menu-button button-pop grid h-11 w-11 place-items-center rounded-2xl border border-slate-200 bg-white text-blue-700 shadow-sm md:hidden"
            >
              {menuOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
            {menuOpen ? (
              <div className="kk-public-nav-menu md:hidden">
                <button type="button" onClick={() => go("/blog")}>Blog</button>
                <PublicAuthMenuActions go={go} />
              </div>
            ) : null}
            <GhostButton onClick={() => go("/blog")} className="hidden min-h-10 whitespace-nowrap px-4 md:inline-flex">Blog</GhostButton>
            <PublicAuthHeaderActions navigate={navigate} />
          </div>
        </div>
      </nav>

      <section className="kk-landing-hero-section mx-auto grid max-w-7xl items-center gap-10 px-5 pb-14 pt-10 lg:grid-cols-[minmax(0,1fr)_minmax(440px,0.9fr)] lg:pb-20 lg:pt-16">
        <div>
          <div className="kk-landing-kicker mb-5 inline-flex items-center gap-2 rounded-full border border-white/80 bg-white/85 px-4 py-2 text-sm font-black text-blue-700 shadow-sm shadow-blue-100 backdrop-blur">
            <Sparkles size={16} /> 8. sınıflar için oyunlaştırılmış LGS çalışma platformu
          </div>
          <h1 className="kk-landing-hero-title max-w-3xl text-5xl font-black leading-[1.02] tracking-normal text-slate-950 md:text-7xl">
            Konuları öğren,
            <span className="kk-landing-hero-accent block">başarıyı kazan.</span>
          </h1>
          <p className="mt-6 max-w-2xl text-lg font-semibold leading-8 text-slate-600">
            {brandConfig.appName}; 8. sınıf öğrencileri için konu anlatımı, mini testler, yanlış analizi, günlük seri ve XP sistemiyle çalışan oyunlaştırılmış öğrenme platformudur.
          </p>
          <div className="kk-trust-grid mt-6 grid gap-2 sm:grid-cols-2">
            {trustBullets.map((item) => (
              <div key={item} className="flex items-center gap-2 rounded-2xl bg-white/75 px-3 py-2 text-sm font-black text-slate-700 shadow-sm ring-1 ring-white/80">
                <CheckCircle2 size={17} className="text-cyan-600" /> {item}
              </div>
            ))}
          </div>
          <div className="kk-landing-actions mt-8 flex flex-col gap-3 sm:flex-row">
            <LandingHeroAuthActions navigate={navigate} />
          </div>
        </div>

        <HeroMockup state={state} levelInfo={levelInfo} />
      </section>

      <section className="mx-auto max-w-7xl px-5 py-10">
        <SectionHeader eyebrow="Özellikler" title="Çalışmayı oyun gibi düzenleyen sistem" subtitle="KonuKazan öğrencinin ne yapacağını netleştirir, ilerlemeyi görünür kılar ve yanlışları tekrar planına çevirir." />
        <div className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {featureCards.map(([title, detail, Icon]) => (
            <article key={title} className="button-pop group rounded-[1.75rem] border border-white/80 bg-white/78 p-5 shadow-sm shadow-blue-100/70 backdrop-blur transition hover:-translate-y-1 hover:shadow-xl hover:shadow-blue-200/50">
              <div className="grid h-12 w-12 place-items-center rounded-2xl bg-gradient-to-br from-sky-500 to-cyan-500 text-white shadow-lg shadow-cyan-300/30 transition group-hover:scale-105">
                <Icon size={24} />
              </div>
              <h3 className="mt-4 text-lg font-black text-slate-950">{title}</h3>
              <p className="mt-2 text-sm font-bold leading-6 text-slate-500">{detail}</p>
            </article>
          ))}
        </div>
      </section>

      <section id="how" className="mx-auto max-w-7xl px-5 py-12">
        <SectionHeader eyebrow="Nasıl çalışır?" title="Beş adımda günlük LGS rotası" subtitle="Kullanıcı her girişte ne yapacağını görür: konu, test, yanlış analizi ve küçük ödül." />
        <div className="relative mt-8 grid gap-4 lg:grid-cols-5">
          <div className="absolute left-8 right-8 top-9 hidden h-1 rounded-full bg-gradient-to-r from-sky-300 via-cyan-300 to-violet-300 lg:block" />
          {steps.map(([title, detail], index) => (
            <article key={title} className="relative rounded-[1.75rem] border border-white/80 bg-white/82 p-5 shadow-sm shadow-blue-100/70 backdrop-blur">
              <div className="grid h-12 w-12 place-items-center rounded-2xl bg-gradient-to-br from-sky-500 to-violet-600 text-lg font-black text-white shadow-lg shadow-blue-300/30">{index + 1}</div>
              <h3 className="mt-5 font-black text-slate-950">{title}</h3>
              <p className="mt-2 text-sm font-bold leading-6 text-slate-500">{detail}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 py-12">
        <SectionHeader eyebrow="8. sınıf dersleri" title="Tüm ana LGS dersleri tek rotada" subtitle="Her ders konu anlatımı, mini test ve yanlış analizi akışıyla çalışır." />
        <div className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {subjects.map((subject) => {
            const Icon = subject.icon;
            return (
              <article key={subject.id} className={`button-pop overflow-hidden rounded-[1.9rem] bg-gradient-to-br ${subject.color} p-5 text-white shadow-xl shadow-blue-950/10 transition hover:-translate-y-1`}>
                <div className="flex items-start justify-between">
                  <div className="grid h-14 w-14 place-items-center rounded-2xl bg-white/18 text-white backdrop-blur"><Icon size={27} /></div>
                  <span className="rounded-full bg-white/18 px-3 py-1 text-sm font-black">{subject.badge}</span>
                </div>
                <h3 className="mt-8 text-2xl font-black">{subject.name}</h3>
                <p className="mt-2 text-sm font-bold leading-6 text-white/82">Konu anlatımı + mini test + yanlış analizi</p>
              </article>
            );
          })}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 py-12">
        <SectionHeader eyebrow="Neden KonuKazan?" title="Sadece test değil, çalışma alışkanlığı" subtitle="Geniş platform kalabalığı yerine öğrencinin günlük LGS kararını kolaylaştıran net bir sistem." />
        <div className="mt-7 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {whyCards.map(([title, detail], index) => (
            <article key={title} className="rounded-[1.75rem] border border-white/80 bg-white/80 p-5 shadow-sm shadow-blue-100/70 backdrop-blur">
              <div className="mb-4 inline-flex rounded-full bg-gradient-to-r from-blue-50 to-cyan-50 px-3 py-1 text-sm font-black text-blue-700">0{index + 1}</div>
              <h3 className="text-xl font-black text-slate-950">{title}</h3>
              <p className="mt-2 font-bold leading-7 text-slate-500">{detail}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 py-12">
        <div className="relative overflow-hidden rounded-[2.25rem] bg-gradient-to-br from-blue-600 via-cyan-500 to-violet-700 p-8 text-white shadow-2xl shadow-blue-500/20 md:p-10">
          <div className="kk-hero-card-orb absolute -right-14 -top-16 h-64 w-64 rounded-full bg-white/20 blur-3xl" />
          <div className="relative z-10 grid gap-7 lg:grid-cols-[1fr_auto] lg:items-center">
            <div>
              <p className="font-black text-cyan-100">Bugün ilk konunu kazan.</p>
              <h2 className="mt-2 text-4xl font-black leading-tight md:text-5xl">Günlük rotanı tamamla, öğrenmeye oyun gibi devam et.</h2>
              <p className="mt-4 max-w-2xl font-semibold leading-7 text-white/80">Gerçek kullanıcı hesabınla giriş yap, ilerlemeni kaydet ve KonuKazan rotanı her gün büyüt.</p>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row lg:flex-col">
              <LandingBottomAuthActions navigate={navigate} />
            </div>
          </div>
        </div>
      </section>

      <footer className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-5 pb-8 pt-2 text-center text-sm font-semibold text-slate-500 sm:flex-row sm:text-left">
        <Logo />
        <span>© 2026 KonuKazan.com. Tüm hakları saklıdır.</span>
      </footer>
    </main>
  );
}

function PublicAuthHeaderActions({ navigate }) {
  if (!clerkAuthReady) {
    return hasAuthSession() ? (
      <PrimaryButton onClick={() => navigate("/app/dashboard")} className="min-h-10 px-4">Uygulamaya Aç</PrimaryButton>
    ) : (
      <>
        <GhostButton onClick={() => navigate("/sign-in")} className="hidden min-h-10 px-4 sm:inline-flex">Giriş Yap</GhostButton>
        <PrimaryButton onClick={() => navigate("/sign-up")} className="min-h-10 px-4">Ücretsiz Başla</PrimaryButton>
      </>
    );
  }

  return (
    <>
      <ClerkLoading>
        <span className="hidden h-10 w-28 rounded-2xl bg-white/60 sm:inline-block" />
      </ClerkLoading>
      <ClerkLoaded>
        <SignedOut>
          <GhostButton onClick={() => navigate("/sign-in")} className="hidden min-h-10 px-4 sm:inline-flex">Giriş Yap</GhostButton>
          <PrimaryButton onClick={() => navigate("/sign-up")} className="min-h-10 px-4">Ücretsiz Başla</PrimaryButton>
        </SignedOut>
        <SignedIn>
          <PrimaryButton onClick={() => navigate("/app/dashboard")} className="min-h-10 px-4">Uygulamaya Aç</PrimaryButton>
          <UserButton afterSignOutUrl="/" />
        </SignedIn>
      </ClerkLoaded>
    </>
  );
}

function PublicAuthMenuActions({ go }) {
  if (!clerkAuthReady) {
    return hasAuthSession() ? <button type="button" onClick={() => go("/app/dashboard")}>Uygulamaya Aç</button> : <button type="button" onClick={() => go("/sign-in")}>Giriş Yap</button>;
  }
  return (
    <>
      <ClerkLoading>
        <button type="button" disabled>Yükleniyor</button>
      </ClerkLoading>
      <ClerkLoaded>
        <SignedOut>
          <button type="button" onClick={() => go("/sign-in")}>Giriş Yap</button>
          <button type="button" onClick={() => go("/sign-up")}>Yeni Hesap Kur</button>
        </SignedOut>
        <SignedIn>
          <button type="button" onClick={() => go("/app/dashboard")}>Uygulamaya Aç</button>
        </SignedIn>
      </ClerkLoaded>
    </>
  );
}

function LandingHeroAuthActions({ navigate }) {
  const signedInFallback = !clerkAuthReady && hasAuthSession();
  if (signedInFallback) return <PrimaryButton onClick={() => navigate("/app/dashboard")} icon={ArrowRight}>Uygulamaya Aç</PrimaryButton>;
  return (
    <>
      {clerkAuthReady ? (
        <ClerkLoading>
          <span className="h-12 w-36 rounded-2xl bg-white/60" />
        </ClerkLoading>
      ) : null}
      {clerkAuthReady ? (
        <ClerkLoaded>
          <SignedIn>
            <PrimaryButton onClick={() => navigate("/app/dashboard")} icon={ArrowRight}>Uygulamaya Aç</PrimaryButton>
          </SignedIn>
          <SignedOut>
            <SignedOutHeroActions navigate={navigate} />
          </SignedOut>
        </ClerkLoaded>
      ) : <SignedOutHeroActions navigate={navigate} />}
    </>
  );
}

function SignedOutHeroActions({ navigate }) {
  return (
    <>
      <PrimaryButton onClick={() => navigate("/sign-up")} icon={ArrowRight}>Ücretsiz Başla</PrimaryButton>
      <GhostButton onClick={() => navigate("/sign-in")}>Giriş Yap</GhostButton>
      <button
        type="button"
        onClick={() => navigate("/sign-up")}
        className="kk-google-button button-pop inline-flex min-h-12 items-center justify-center gap-3 rounded-2xl border border-white/80 bg-white px-5 py-3 font-black text-slate-800 shadow-sm shadow-blue-100 transition hover:-translate-y-0.5 hover:shadow-lg"
      >
        <span aria-hidden="true" className="kk-google-mark grid h-6 w-6 place-items-center rounded-full bg-gradient-to-br from-blue-500 via-red-400 to-yellow-400 text-xs font-black text-white" />
        Google ile Devam Et
      </button>
    </>
  );
}

function LandingBottomAuthActions({ navigate }) {
  const appButton = <PrimaryButton onClick={() => navigate("/app/dashboard")} className="bg-white text-blue-700 hover:bg-white">Uygulamaya Aç</PrimaryButton>;
  const authButtons = (
    <>
      <PrimaryButton onClick={() => navigate("/sign-up")} className="bg-white text-blue-700 hover:bg-white">Ücretsiz Başla</PrimaryButton>
      <GhostButton onClick={() => navigate("/sign-in")} className="border-white/25 bg-white/14 text-white hover:bg-white/20">Giriş Yap</GhostButton>
    </>
  );
  if (!clerkAuthReady) return hasAuthSession() ? appButton : authButtons;
  return (
    <>
      <ClerkLoading>
        <span className="h-12 w-36 rounded-2xl bg-white/20" />
      </ClerkLoading>
      <ClerkLoaded>
        <SignedIn>{appButton}</SignedIn>
        <SignedOut>{authButtons}</SignedOut>
      </ClerkLoaded>
    </>
  );
}

function HeroMockup({ state, levelInfo }) {
  const tasks = [
    ["Konu kartı oku", "+25 XP", BookOpen],
    ["5 soruluk mini test", "+30 XP", Target],
    ["Yanlış avı", "+20 XP", BarChart3],
  ];

  return (
    <div className="kk-landing-mockup relative">
      <div className="kk-mockup-glow absolute -inset-6 rounded-[2.5rem] bg-gradient-to-br from-cyan-200/50 to-violet-200/60 blur-2xl" />
      <div className="relative overflow-hidden rounded-[2.2rem] border border-white bg-white/86 p-4 shadow-2xl shadow-blue-950/12 backdrop-blur-xl">
        <div className="rounded-[1.8rem] bg-slate-950 p-3">
          <div className="relative overflow-hidden rounded-[1.45rem] bg-gradient-to-br from-slate-50 via-white to-blue-50 p-5">
            <div className="absolute right-6 top-6 h-24 w-24 rounded-full bg-cyan-200/50 blur-2xl" />
            <div className="relative z-10 flex items-start justify-between gap-4">
              <div>
                <p className="kk-mockup-eyebrow text-xs font-black uppercase tracking-[0.14em] text-slate-400">Bugünün rotası</p>
                <h3 className="kk-mockup-title mt-1 text-2xl font-black text-slate-950">3 görev kaldı</h3>
              </div>
              <div className="flex gap-2">
                <span className="rounded-2xl bg-rose-50 px-3 py-2 text-sm font-black text-rose-600">♥ {state.hearts}</span>
                <span className="rounded-2xl bg-amber-50 px-3 py-2 text-sm font-black text-amber-600">◎ {state.coins}</span>
              </div>
            </div>

            <div className="relative z-10 mt-5 grid gap-4 lg:grid-cols-[1fr_11rem]">
              <div className="rounded-[1.6rem] bg-gradient-to-br from-blue-600 via-cyan-500 to-violet-600 p-5 text-white shadow-xl shadow-blue-500/20">
                <p className="font-bold text-blue-100">Seri</p>
                <div className="mt-1 flex items-center justify-between">
                  <p className="text-4xl font-black">{state.streak || 1} gün</p>
                  <Flame className="animate-[kkFloat_3s_ease-in-out_infinite]" size={46} fill="currentColor" />
                </div>
                <div className="mt-5">
                  <XPBar xp={state.xp || 180} levelInfo={levelInfo} />
                </div>
              </div>
              <div className="grid place-items-center rounded-[1.6rem] border border-white/70 bg-white/70 p-4 text-center shadow-inner">
                <img src={brandConfig.profileImage} alt="KonuKazan koçu" className="kk-brand-icon-frame h-24 w-24 animate-[kkFloat_4s_ease-in-out_infinite] rounded-3xl object-cover shadow-xl" />
                <p className="mt-2 text-sm font-black text-slate-950">KonuKazan koçu</p>
                <span className="mt-2 rounded-full bg-cyan-50 px-3 py-1 text-xs font-black text-cyan-700">+25 XP</span>
              </div>
            </div>

            <div className="relative z-10 mt-4 grid gap-3">
              {tasks.map(([task, xp, Icon], index) => (
                <div key={task} className="button-pop flex items-center justify-between rounded-3xl bg-white p-4 shadow-sm" style={{ animationDelay: `${index * 120}ms` }}>
                  <div className="flex items-center gap-3">
                    <div className="grid h-11 w-11 place-items-center rounded-2xl bg-gradient-to-br from-blue-600 to-cyan-400 text-white"><Icon size={20} /></div>
                    <p className="font-black text-slate-950">{task}</p>
                  </div>
                  <span className="rounded-2xl bg-cyan-50 px-3 py-2 text-sm font-black text-cyan-700">{xp}</span>
                </div>
              ))}
            </div>

            <div className="relative z-10 mt-4 rounded-3xl bg-gradient-to-r from-amber-300 to-orange-400 p-4 text-white shadow-lg shadow-orange-300/30">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-black text-white/80">Sandık ödülü</p>
                  <p className="text-xl font-black">3 görev bitir, ödülü aç</p>
                </div>
                <Award className="animate-pulse" size={38} />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function SectionHeader({ eyebrow, title, subtitle }) {
  return (
    <div>
      <p className="text-sm font-black uppercase tracking-[0.16em] text-blue-600">{eyebrow}</p>
      <h2 className="mt-2 max-w-3xl text-3xl font-black leading-tight text-slate-950 md:text-5xl">{title}</h2>
      <p className="mt-3 max-w-2xl font-semibold leading-7 text-slate-500">{subtitle}</p>
    </div>
  );
}
