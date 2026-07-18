import { Component, lazy, Suspense } from "react";
import { useAuth } from "@clerk/clerk-react";
import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import { AppLayout } from "./components/layout/AppLayout";
import { ScrollToTop } from "./components/layout/ScrollToTop";
import { CookieBanner } from "./components/ui/CookieBanner";
import { isBtylckAdminIdentity } from "./config/adminAccess";
import { ClerkSessionBridge } from "./integrations/ClerkSessionBridge";
import { clerkAuthReady, hasAuthSession } from "./lib/supabaseAuth";
import { applySeo } from "./lib/seo";
import { useGameState } from "./store/useGameState";
import { Auth } from "./pages/Auth";
import { AboutPage } from "./pages/About";
import { Blog } from "./pages/Blog";
import { Landing } from "./pages/Landing";
import { Onboarding } from "./pages/Onboarding";
import { ProfileComplete } from "./pages/ProfileComplete";

function lazyPage(exportName) {
  return lazy(() => import("./pages/AppPages").then((module) => ({ default: module[exportName] })));
}

const CoachPage = lazyPage("CoachPage");
const AdminPanelPage = lazyPage("AdminPanelPage");
const Dashboard = lazy(() => import("./pages/dashboard/KonuKazanDashboard").then((module) => ({ default: module.KonuKazanDashboard })));
const EditorPanelPage = lazyPage("EditorPanelPage");
const ExamPage = lazyPage("ExamPage");
const ExamResultsPage = lazyPage("ExamResultsPage");
const InstitutionPanelPage = lazyPage("InstitutionPanelPage");
const LeaguePage = lazyPage("LeaguePage");
const LessonPage = lazyPage("LessonPage");
const LessonPathPage = lazyPage("LessonPathPage");
const ProfilePage = lazyPage("ProfilePage");
const PublicProfilePage = lazyPage("PublicProfilePage");
const QuizPage = lazyPage("QuizPage");
const ReportsPage = lazyPage("ReportsPage");
const ResultsPage = lazyPage("ResultsPage");
const ShopPage = lazyPage("ShopPage");
const StatsPage = lazyPage("StatsPage");
const NotesPage = lazyPage("SummariesPage");
const ObpCalculatorPage = lazyPage("ObpCalculatorPage");
const PlusPage = lazyPage("PlusPage");
const TeacherPanelPage = lazyPage("TeacherPanelPage");
const TestsPage = lazyPage("TestsPage");
const TopicDetailPage = lazyPage("TopicDetailPage");
const VideosPage = lazyPage("VideosPage");
const WrongsPage = lazyPage("WrongsPage");
const ExamsPage = lazyPage("ExamsPage");
const WeeklyExamPage = lazyPage("WeeklyExamPage");
const WeeklyExamResultPage = lazyPage("WeeklyExamResultPage");
const WeeklyExamLeaderboardPage = lazyPage("WeeklyExamLeaderboardPage");

export default function App() {
  const game = useGameState();

  return (
    <>
      <SeoController />
      {clerkAuthReady ? <ClerkSessionBridge game={game} /> : null}
      <ScrollToTop />
      <Routes>
        <Route path="/" element={<Landing game={game} />} />
        <Route path="/login" element={<PublicOnlyRoute><Auth game={game} /></PublicOnlyRoute>} />
        <Route path="/register" element={<PublicOnlyRoute><Auth game={game} /></PublicOnlyRoute>} />
        <Route path="/sign-in" element={<PublicOnlyRoute><Auth game={game} /></PublicOnlyRoute>} />
        <Route path="/sign-up" element={<PublicOnlyRoute><Auth game={game} /></PublicOnlyRoute>} />
        <Route path="/forgot-password" element={<PublicOnlyRoute><Auth game={game} /></PublicOnlyRoute>} />
        <Route path="/blog" element={<Navigate to="/bloglar" replace />} />
        <Route path="/bloglar" element={<Blog />} />
        <Route path="/obp-hesapla" element={<Navigate to="/obp-hesaplama" replace />} />
        <Route path="/obp-hesaplama" element={<PageShell><ObpCalculatorPage standalone /></PageShell>} />
        <Route path="/hakkinda" element={<AboutPage />} />
        <Route path="/profile" element={<RequireAuth><Navigate to="/app/profile" replace /></RequireAuth>} />
        <Route path="/plus" element={<RequireAuth><Navigate to="/app/plus" replace /></RequireAuth>} />
        <Route path="/exams" element={<RequireAuth><Navigate to="/app/exams" replace /></RequireAuth>} />
        <Route path="/exam/:examId" element={<RequireAuth><NavigateToAppExam /></RequireAuth>} />
        <Route path="/exam/:examId/result" element={<RequireAuth><NavigateToAppExamResult /></RequireAuth>} />
        <Route path="/exam/:examId/leaderboard" element={<RequireAuth><NavigateToAppExamLeaderboard /></RequireAuth>} />
        <Route path="/profile-complete" element={<RequireAuth><ProfileComplete game={game} /></RequireAuth>} />
        <Route path="/onboarding" element={<Onboarding game={game} />} />
        <Route path="/app" element={<RequireAuth><RequireProfile game={game}><AppLayout game={game} /></RequireProfile></RequireAuth>}>
          <Route index element={<Navigate to="/app/dashboard" replace />} />
          <Route path="dashboard" element={<PageShell><Dashboard /></PageShell>} />
          <Route path="path" element={<PageShell><LessonPathPage /></PageShell>} />
          <Route path="topic/:id" element={<PageShell><TopicDetailPage /></PageShell>} />
          <Route path="lesson/:topicId/:lessonId" element={<PageShell><LessonPage /></PageShell>} />
          <Route path="quiz/:quizId" element={<PageShell><QuizPage /></PageShell>} />
          <Route path="results" element={<PageShell><ResultsPage /></PageShell>} />
          <Route path="tests" element={<PageShell><TestsPage /></PageShell>} />
          <Route path="exams" element={<PageShell><ExamsPage /></PageShell>} />
          <Route path="exam/:examId" element={<PageShell><WeeklyExamPage /></PageShell>} />
          <Route path="exam/:examId/result" element={<PageShell><WeeklyExamResultPage /></PageShell>} />
          <Route path="exam/:examId/leaderboard" element={<PageShell><WeeklyExamLeaderboardPage /></PageShell>} />
          <Route path="videos" element={<PageShell><VideosPage /></PageShell>} />
          <Route path="notes" element={<PageShell><NotesPage /></PageShell>} />
          <Route path="obp" element={<PageShell><ObpCalculatorPage /></PageShell>} />
          <Route path="summaries" element={<Navigate to="/app/notes" replace />} />
          <Route path="league" element={<PageShell><LeaguePage /></PageShell>} />
          <Route path="profile" element={<PageShell><ProfilePage /></PageShell>} />
          <Route path="plus" element={<PageShell><PlusPage /></PageShell>} />
          <Route path="profile/:username" element={<PageShell><PublicProfilePage /></PageShell>} />
          <Route path="wrongs" element={<PageShell><WrongsPage /></PageShell>} />
          <Route path="stats" element={<PageShell><StatsPage /></PageShell>} />
          <Route path="coach" element={<PageShell><CoachPage /></PageShell>} />
          <Route path="shop" element={<PageShell><ShopPage /></PageShell>} />
          <Route path="exam" element={<PageShell><ExamPage /></PageShell>} />
          <Route path="exam-results" element={<PageShell><ExamResultsPage /></PageShell>} />
          <Route path="reports" element={<PageShell><ReportsPage /></PageShell>} />
          <Route path="admin" element={<RequireRole game={game} roles={["admin"]}><PageShell><AdminPanelPage /></PageShell></RequireRole>} />
          <Route path="teacher" element={<RequireRole game={game} roles={["teacher"]}><PageShell><TeacherPanelPage /></PageShell></RequireRole>} />
          <Route path="institution" element={<RequireRole game={game} roles={["admin"]}><PageShell><InstitutionPanelPage /></PageShell></RequireRole>} />
          <Route path="editor" element={<RequireRole game={game} roles={["admin"]}><PageShell><EditorPanelPage /></PageShell></RequireRole>} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <CookieBanner />
    </>
  );
}

function SeoController() {
  const location = useLocation();
  const pathname = location.pathname;

  if (pathname === "/") {
    applySeo({
      title: "KonuKazan | LGS Konu Anlatımı, Mini Test ve Çalışma Takibi",
      description:
        "KonuKazan, 8. sınıf ve LGS öğrencileri için konu anlatımı, mini test, gelişim takibi ve günlük çalışma rotası sunan eğitim platformudur.",
      pathname,
      canonicalPath: "/",
    });
    return null;
  }

  if (pathname === "/hakkinda") {
    applySeo({
      title: "KonuKazan Hakkında | Batu Yalçuk ve YLCK Labs",
      description:
        "Batu Yalçuk ve YLCK Labs tarafından geliştirilen KonuKazan'ın LGS çalışma sürecini nasıl daha sakin, anlaşılır ve düzenli hâle getirdiğini keşfedin.",
      pathname,
      canonicalPath: "/hakkinda",
    });
    return null;
  }

  if (pathname === "/bloglar" || pathname === "/blog") {
    applySeo({
      title: "KonuKazan Blog | 2026 LGS Kaynaklari, Duyurular ve Rehberler",
      description:
        "2026 LGS kaynaklari, soru kitapciklari, duyurular ve calisma rehberleri KonuKazan Blog sayfasinda bir arada.",
      pathname,
      canonicalPath: "/bloglar",
    });
    return null;
  }

  if (pathname === "/obp-hesaplama" || pathname === "/obp-hesapla") {
    applySeo({
      title: "LGS Tercih Merkezi | OBP Hesaplama ve Tercihlerim | KonuKazan",
      description:
        "KonuKazan LGS Tercih Merkezi ile OBP hesapla, il ve ilceye gore okullari filtrele, tercih listeni olustur ve Derslit AI ile tercih risk analizini gor.",
      pathname,
      canonicalPath: "/obp-hesaplama",
    });
    return null;
  }

  if (
    pathname === "/login" ||
    pathname === "/register" ||
    pathname === "/sign-in" ||
    pathname === "/sign-up" ||
    pathname === "/forgot-password" ||
    pathname === "/onboarding" ||
    pathname === "/profile-complete"
  ) {
    const isSignUp = pathname === "/register" || pathname === "/sign-up";
    applySeo({
      title: isSignUp ? "Ücretsiz Hesap Oluştur | KonuKazan" : "Giriş Yap | KonuKazan",
      description: isSignUp
        ? "KonuKazan hesabını ücretsiz oluştur ve LGS çalışma rotanı başlat."
        : "KonuKazan hesabına giriş yap ve LGS çalışma rotana kaldığın yerden devam et.",
      pathname,
      canonicalPath: pathname,
      robots: "noindex,nofollow",
    });
    return null;
  }

  if (pathname.startsWith("/app")) {
    applySeo({
      title: "KonuKazan Uygulamasi",
      description: "KonuKazan ogrenci uygulama alani.",
      pathname,
      canonicalPath: pathname,
      robots: "noindex,nofollow",
    });
    return null;
  }

  applySeo({
    title: "KonuKazan | LGS Calisma Platformu",
    description: "KonuKazan ile LGS konu anlatimi, mini test ve ogrenci gelisim takibi yapin.",
    pathname,
    canonicalPath: pathname,
  });
  return null;
}

function RequireAuth({ children }) {
  if (clerkAuthReady) return <RequireClerkAuth>{children}</RequireClerkAuth>;
  if (!hasAuthSession()) return <Navigate to="/login" replace />;
  return children;
}

function RequireClerkAuth({ children }) {
  const { isLoaded, isSignedIn } = useAuth();
  if (!isLoaded) return <PageLoading />;
  if (!isSignedIn) return <Navigate to="/sign-in" replace />;
  return children;
}

function PublicOnlyRoute({ children }) {
  if (clerkAuthReady) return <ClerkPublicOnlyRoute>{children}</ClerkPublicOnlyRoute>;
  if (hasAuthSession()) return <Navigate to="/app/dashboard" replace />;
  return children;
}

function ClerkPublicOnlyRoute({ children }) {
  const { isLoaded, isSignedIn } = useAuth();
  if (!isLoaded) return <PageLoading />;
  if (isSignedIn) return <Navigate to="/app/dashboard" replace />;
  return children;
}

function NavigateToAppExam() {
  return <Navigate to={window.location.pathname.replace(/^\/exam\//, "/app/exam/")} replace />;
}

function NavigateToAppExamResult() {
  return <Navigate to={window.location.pathname.replace(/^\/exam\//, "/app/exam/")} replace />;
}

function NavigateToAppExamLeaderboard() {
  return <Navigate to={window.location.pathname.replace(/^\/exam\//, "/app/exam/")} replace />;
}

function RequireProfile({ game, children }) {
  if (clerkAuthReady) return children;
  const isDemo = String(game.state.userId || "").startsWith("demo-");
  if (!isDemo && !game.state.profileCompleted) return <Navigate to="/profile-complete" replace />;
  return children;
}

function RequireRole({ game, roles, children }) {
  if (roles.includes("admin") && !isBtylckAdminIdentity(game.state)) return <Navigate to="/app/dashboard" replace />;
  if (roles.includes("admin") && !game.state.roleVerified) return <Navigate to="/app/dashboard" replace />;
  if (!roles.includes(game.state.role)) return <Navigate to="/app/dashboard" replace />;
  return children;
}

function PageShell({ children }) {
  return (
    <AppErrorBoundary>
      <Suspense fallback={<PageLoading />}>
        {children}
      </Suspense>
    </AppErrorBoundary>
  );
}

function PageLoading() {
  return (
    <section className="nexa-loading-screen" aria-label="Yukleniyor" role="status">
      <div className="nexa-loading-stack">
        <div className="nexa-loading-spinner" aria-hidden="true" />
        <img className="nexa-loading-logo" src="/brand/ylck-labs-logo.png" alt="YLCK Labs" width="64" height="64" />
        <p className="nexa-loading-title">YLCK Labs</p>
      </div>
    </section>
  );
}
class AppErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidUpdate(previousProps) {
    if (this.state.hasError && previousProps.children !== this.props.children) {
      this.setState({ hasError: false });
    }
  }

  render() {
    if (!this.state.hasError) return this.props.children;
    return (
      <section className="page-enter grid min-h-[420px] place-items-center">
        <div className="premium-card max-w-xl rounded-[2rem] p-6 text-center">
          <p className="text-3xl font-black text-slate-900">Sayfa yüklenemedi</p>
          <p className="mt-2 font-semibold text-slate-500">Geçici bir sorun oluştu. Sayfayı yenileyebilir veya ana sayfaya dönebilirsin.</p>
          <button type="button" onClick={() => window.location.assign("/app/dashboard")} className="button-pop mt-5 rounded-2xl bg-indigo-900 px-5 py-3 font-black text-white shadow-lg shadow-neutral-950/20">
            Ana sayfaya dön
          </button>
        </div>
      </section>
    );
  }
}
