import {
  AlertTriangle,
  BarChart3,
  BookOpen,
  Brain,
  CalendarCheck,
  Check,
  ChevronRight,
  Clock3,
  Flame,
  MessageCircle,
  LineChart,
  Play,
  Rocket,
  Sparkles,
  Target,
  Trophy,
  Video,
} from "lucide-react";
import { memo, useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate, useOutletContext } from "react-router-dom";
import { ProfilePhoto } from "../../components/ui/ProfilePhoto";
import { dashboardStudyFlow, dashboardSubjects, dashboardWeakTopics, dashboardWeeklyQuestions } from "../../data/dashboardMock";
import { topics } from "../../data/topics";
import { fetchLeagueProfiles } from "../../lib/supabaseDb";
import { studentDisplayName } from "../../utils/displayName";
import { topicProgress } from "../../utils/progress";
import { buildDailyLearningRoute, getAdaptiveFocus } from "../../engine/learningEngine";

function useGame() {
  return useOutletContext();
}

export function KonuKazanDashboard() {
  const game = useGame();
  const navigate = useNavigate();
  const focus = useMemo(() => getAdaptiveFocus(game.state), [game.state]);
  const route = useMemo(() => buildDailyLearningRoute(game.state), [game.state]);
  const [league, setLeague] = useState({ rank: "-", weeklyXp: game.state.xp || 0, nextGap: null, tier: "Bronz Lig", loading: true });
  const displayName = studentDisplayName(game.state, "Öğrenci");
  const dailyGoal = Math.max(1, Number(game.state.dailyGoal || 40));
  const solvedToday = Math.min(dailyGoal, Math.max(Number(game.state.solvedToday || 0), Number(game.state.dailyCompleted || 0) * 8));
  const dailyPercent = Math.round((solvedToday / dailyGoal) * 100);
  const subjects = useMemo(() => buildSubjectProgress(game.state), [game.state]);
  const weakTopics = useMemo(() => buildWeakTopics(game.state, focus), [game.state, focus]);
  const weakTopic = weakTopics[0];
  const recentTests = useMemo(() => buildRecentTests(game.state), [game.state]);
  const weeklyData = useMemo(() => buildWeeklyData(game.state), [game.state]);
  const flow = useMemo(() => buildStudyFlow(route, focus), [route, focus]);
  const continueTarget = useMemo(() => buildContinueTarget(game.state, route, focus), [game.state, route, focus]);
  const weeklySolved = useMemo(() => weeklyData.reduce((sum, item) => sum + Number(item.value || 0), 0), [weeklyData]);
  const averageSuccess = useMemo(() => recentTests.length ? Math.round(recentTests.reduce((sum, test) => sum + Number(test.percent || 0), 0) / recentTests.length) : 0, [recentTests]);
  const completedTasks = Math.min(3, Math.max(Number(game.state.dailyCompleted || 0), solvedToday > 0 ? 1 : 0));
  const studyMinutes = Math.max(0, Number(game.state.studyMinutesToday || game.state.todayMinutes || completedTasks * 12));
  const strongestSubject = useMemo(() => subjects.reduce((best, item) => (!best || item.progress > best.progress ? item : best), null), [subjects]);
  const weakestSubject = useMemo(() => subjects.reduce((weak, item) => (!weak || item.progress < weak.progress ? item : weak), null), [subjects]);
  const leagueProgress = useMemo(() => getLeagueProgress(game.state.xp || 0), [game.state.xp]);
  const openContinue = useCallback(() => navigate(continueTarget.path), [navigate, continueTarget.path]);
  const openPath = useCallback(() => navigate("/app/path"), [navigate]);
  const openTests = useCallback(() => navigate("/app/tests"), [navigate]);
  const openSuggestedTest = useCallback(() => navigate(`/app/quiz/${weakTopic?.topicId || focus.topic.id}?count=15`), [navigate, weakTopic?.topicId, focus.topic.id]);
  const openQuickTest = useCallback(() => navigate(`/app/quiz/${weakTopic?.topicId || focus.topic.id}?count=10&difficulty=all`), [navigate, weakTopic?.topicId, focus.topic.id]);
  const openVideos = useCallback(() => navigate("/app/videos"), [navigate]);
  const openSummary = useCallback(() => navigate(`/app/lesson/${focus.topic.id}/mini-anlatim`), [navigate, focus.topic.id]);
  const openCoach = useCallback(() => navigate("/app/coach"), [navigate]);
  const openSubject = useCallback((subject) => navigate(`/app/topic/${subject.topicId}`), [navigate]);
  const openPractice = useCallback((topic) => navigate(`/app/quiz/${topic.topicId}?count=10`), [navigate]);
  const openFlowStep = useCallback((step) => navigate(step.path), [navigate]);
  const openResult = useCallback((test) => navigate(test.resultPath || "/app/results"), [navigate]);
  const openLeague = useCallback(() => navigate("/app/league"), [navigate]);
  const openFocusTest = useCallback(() => navigate(`/app/quiz/${focus.topic.id}?count=10`), [navigate, focus.topic.id]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "auto" });
  }, []);

  useEffect(() => {
    let active = true;
    const username = String(game.state.username || game.state.profileLink || "").replace("@", "");
    fetchLeagueProfiles({
      userId: game.state.userId,
      email: game.state.email,
      username,
      xp: game.state.xp,
    }, 100)
      .then((players) => {
        if (!active) return;
        const current = { id: game.state.userId, email: game.state.email, username, xp: game.state.xp || 0 };
        const board = [...players];
        if (!board.some((item) => item.id === current.id || item.email === current.email || item.username === current.username)) board.push(current);
        board.sort((a, b) => Number(b.xp || 0) - Number(a.xp || 0));
        const index = board.findIndex((item) => item.id === current.id || item.email === current.email || item.username === current.username);
        const previous = index > 0 ? board[index - 1] : null;
        const rank = index >= 0 ? index + 1 : "-";
        const nextGap = previous ? Math.max(0, Number(previous.xp || 0) - Number(current.xp || 0) + 1) : 0;
        setLeague({ rank, weeklyXp: current.xp, nextGap, tier: leagueNameForXp(current.xp), loading: false });
      })
      .catch(() => {
        if (active) setLeague({ rank: "-", weeklyXp: game.state.xp || 0, nextGap: null, tier: leagueNameForXp(game.state.xp), loading: false });
      });
    return () => {
      active = false;
    };
  }, [game.state.userId, game.state.email, game.state.username, game.state.profileLink, game.state.xp]);

  return (
    <section className="page-enter kk-dashboard kk-dashboard-editorial kk-student-home min-h-[calc(100vh-7rem)] pb-8">
      <div className="kk-dashboard-shell mx-auto grid w-full gap-5 xl:grid-cols-[minmax(0,1fr)_24rem]">
        <main className="kk-dashboard-main min-w-0 space-y-5">
          <MemoWelcomeHeader
            game={game}
            displayName={displayName}
            focus={focus}
            dailyGoal={dailyGoal}
            solvedToday={solvedToday}
            dailyPercent={dailyPercent}
            league={league}
            flow={flow}
            weakTopic={weakTopic}
            continueTarget={continueTarget}
            onContinue={openContinue}
            onPlan={openPath}
          />

          <div className="grid gap-5 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)]">
            <MemoDailyGoalCard dailyGoal={dailyGoal} solvedToday={solvedToday} progress={dailyPercent} completedTasks={completedTasks} studyMinutes={studyMinutes} onStart={openTests} />
            <MemoDerslitSuggestionCard focus={focus} weakTopic={weakTopic} onTest={openSuggestedTest} onPlan={openPath} />
          </div>

          <MemoQuickTestLaunchCard
            focus={focus}
            weakTopic={weakTopic}
            onTest={openQuickTest}
            onVideo={openVideos}
            onSummary={openSummary}
            onCoach={openCoach}
          />

          <MemoSubjectProgressGrid subjects={subjects} onOpen={openSubject} />

          <div className="grid gap-5 lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)]">
            <MemoWeakTopicsCard topics={weakTopics} onPractice={openPractice} />
            <MemoStudyFlowCard steps={flow} onOpen={openFlowStep} />
          </div>

          <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
            <MemoRecentTestsCard tests={recentTests} onOpen={openResult} />
            <MemoWeeklyProgressChart data={weeklyData} />
          </div>
        </main>

        <aside className="kk-dashboard-aside space-y-5">
          <MemoStreakCard game={game} onStart={openTests} />
          <MemoLeagueMiniCard game={game} league={league} leagueProgress={leagueProgress} onOpen={openLeague} />
          <MemoQuickStatsCard game={game} dailyPercent={dailyPercent} weeklySolved={weeklySolved} averageSuccess={averageSuccess} strongestSubject={strongestSubject} weakestSubject={weakestSubject} />
          <MemoLgsCountdownCard />
          <MemoQuickTestCard focus={focus} onStart={openFocusTest} />
          <MemoWeeklyTargetCard weeklySolved={weeklySolved} target={180} />
          <MemoDerslitMiniMessageCard focus={focus} weakTopic={weakTopic} />
        </aside>
      </div>
    </section>
  );
}

function WelcomeHeader({ game, displayName, focus, dailyGoal, solvedToday, dailyPercent, league, flow, weakTopic, continueTarget, onContinue, onPlan }) {
  const safeName = displayName || "Öğrenci";
  const primaryTopic = weakTopic?.topic || focus.topic.name;
  const remainingQuestions = Math.max(10, Math.min(20, dailyGoal - solvedToday || 20));
  const planItems = [
    { label: `${remainingQuestions} Matematik sorusu`, detail: "Günlük tempo" },
    { label: "10 Paragraf sorusu", detail: "Okuma gücü" },
    { label: `${primaryTopic} tekrarı`, detail: flow?.[0]?.minutes ? `${flow[0].minutes} dk Derslit odağı` : "Derslit odağı" },
  ];
  return (
    <header className="kk-home-welcome kk-dashboard-hero kk-mission-hero rounded-[2rem] border border-white/70 bg-white/82 p-5 shadow-xl shadow-slate-950/6 backdrop-blur md:p-6">
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-stretch">
        <div className="min-w-0">
          <p className="inline-flex rounded-full bg-blue-50 px-3 py-1 text-xs font-black text-blue-700 ring-1 ring-blue-100">KonuKazan öğrenci paneli</p>
          <h1 className="mt-3 text-3xl font-black leading-tight text-slate-950 md:text-5xl">Merhaba, {safeName} 👋</h1>
          <p className="mt-2 max-w-2xl text-base font-bold leading-7 text-slate-600">Bugünkü planın hazır. Ne yapacağını düşünmeden tek butonla devam et.</p>
          <div className="kk-plan-list mt-5 grid gap-3">
            {planItems.map((item, index) => (
              <div key={item.label} className="kk-plan-row">
                <span>{index + 1}</span>
                <div className="min-w-0">
                  <strong>{item.label}</strong>
                  <small>{item.detail}</small>
                </div>
              </div>
            ))}
          </div>
          <div className="mt-5 flex flex-col gap-3 sm:flex-row">
            <button type="button" onClick={onContinue} className="button-pop primary-button inline-flex min-h-12 items-center justify-center gap-2 px-5 font-black text-white">
              Kaldığın Yerden Devam Et <Play size={18} fill="currentColor" />
            </button>
            <button type="button" onClick={onPlan} className="button-pop inline-flex min-h-12 items-center justify-center rounded-2xl border border-blue-100 bg-blue-50 px-5 font-black text-blue-700">
              Planı Gör
            </button>
          </div>
        </div>
        <div className="kk-mission-coach rounded-[1.7rem] border border-white/70 bg-slate-950 p-5 shadow-xl shadow-blue-950/20">
          <div className="flex items-center gap-3">
            <ProfilePhoto game={game} size="md" editable={false} className="border-cyan-100" />
            <div className="min-w-0">
              <p className="text-xs font-black uppercase text-neutral-700">Derslit önerisi</p>
              <h2 className="truncate text-xl font-black text-neutral-950">{primaryTopic}</h2>
            </div>
          </div>
          <p className="mt-4 text-sm font-bold leading-6 text-stone-700">
            {weakTopic ? `Bu konuda başarı oranın %${weakTopic.success}. Önce kısa tekrar, sonra 15 soru çöz.` : "Bugün kısa tekrar ve mini testle günlük serini koru."}
          </p>
          <div className="mt-4 rounded-2xl bg-white/10 p-3">
            <p className="text-xs font-black uppercase text-stone-500">Devam hedefi</p>
            <p className="mt-1 truncate font-black text-neutral-950">{continueTarget.label}</p>
          </div>
        </div>
      </div>
      <div className="kk-hero-stat-grid mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <HeroStat label="Günlük hedef" value={`${solvedToday}/${dailyGoal}`} detail={`%${dailyPercent} tamamlandı`} />
        <HeroStat label="Seri günü" value={`${game.state.streak || 0}`} detail="Düzenli çalışma" />
        <HeroStat label="Toplam XP" value={game.state.xp || 0} detail="Seviye puanı" />
        <HeroStat label="Lig sırası" value={league.loading ? "..." : league.rank || "-"} detail={league.tier} />
      </div>
    </header>
  );
}

function HeroStat({ label, value, detail }) {
  return (
    <div className="kk-hero-stat rounded-3xl border border-white/70 bg-white/70 p-4 shadow-sm">
      <p className="text-xs font-black uppercase text-slate-400">{label}</p>
      <p className="mt-1 truncate text-2xl font-black text-slate-950">{value}</p>
      <p className="mt-1 truncate text-sm font-bold text-slate-500">{detail}</p>
    </div>
  );
}

function DailyGoalCard({ dailyGoal, solvedToday, progress, completedTasks, studyMinutes, onStart }) {
  const remaining = Math.max(0, dailyGoal - solvedToday);
  const complete = remaining === 0;
  return (
    <article className="kk-dashboard-card kk-daily-goal-card rounded-[2rem] p-5 md:p-6">
      <CardTitle icon={Target} eyebrow="Bugünkü hedef" title={complete ? "Bugünkü hedef tamamlandı 🎉" : "Çalışma hedefin hazır"} />
      <div className="kk-daily-metric-grid mt-5 grid gap-3 sm:grid-cols-2">
        <Metric label="Bugün çözülen" value={`${solvedToday} soru`} />
        <Metric label="Günlük hedef" value={`${dailyGoal} soru`} />
        <Metric label="Tamamlanan görev" value={`${completedTasks}/3`} />
        <Metric label="Çalışma süresi" value={`${studyMinutes} dk`} />
      </div>
      <div className="mt-5">
        <div className="flex items-center justify-between text-sm font-black text-slate-500">
          <span>{complete ? "Seri korundu" : `Hedefe ulaşmak için ${remaining} soru kaldı`}</span>
          <span>%{progress}</span>
        </div>
        <ProgressBar value={progress} className="mt-2 h-4" />
      </div>
      <button type="button" onClick={onStart} className="button-pop primary-button mt-5 inline-flex min-h-11 w-full items-center justify-center gap-2 px-5 font-black text-white sm:w-auto">
        Çalışmaya Başla <Play size={18} fill="currentColor" />
      </button>
    </article>
  );
}

function SubjectProgressGrid({ subjects, onOpen }) {
  return (
    <section className="kk-dashboard-card rounded-[2rem] p-5 md:p-6">
      <CardTitle icon={BookOpen} eyebrow="Derslere hızlı giriş" title="Kaldığın yerden devam et" detail="Her ders kartı son çalışılan konuya bağlanır." />
      <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        {subjects.map((subject, index) => (
          <button
            type="button"
            key={subject.id}
            onClick={() => onOpen(subject)}
            className={`kk-subject-card button-pop min-h-[11.5rem] rounded-[1.5rem] border p-4 text-left transition focus-visible:outline focus-visible:outline-4 focus-visible:outline-blue-200 ${index === 0 ? "border-blue-200 bg-blue-50/80" : "border-slate-100 bg-white/78"}`}
          >
            <div className="flex items-start justify-between gap-3">
              <span className={`grid h-11 w-11 place-items-center rounded-2xl text-sm font-black text-white shadow-lg ${subjectIconTone(index)}`}>{subject.icon}</span>
              <ChevronRight size={18} className="text-slate-400" />
            </div>
            <h3 className="mt-4 truncate text-lg font-black text-slate-950">{subject.name}</h3>
            <p className="mt-1 truncate text-sm font-bold text-slate-500">Son konu: {subject.lastTopic}</p>
            <ProgressBar value={subject.progress} className="mt-4 h-2.5" />
            <p className="mt-2 text-sm font-black text-blue-700">%{subject.progress} tamamlandı</p>
          </button>
        ))}
      </div>
    </section>
  );
}

function WeakTopicsCard({ topics: weakTopics, onPractice }) {
  return (
    <section className="kk-dashboard-card rounded-[2rem] p-5 md:p-6">
      <CardTitle icon={AlertTriangle} eyebrow="Zayıf konular" title="Önce buraları güçlendir" detail="Başarı oranı %80 altında kalan konular listelenir." />
      <div className="mt-5 space-y-3">
        {weakTopics.length ? weakTopics.map((item) => (
          <div key={`${item.lesson}-${item.topic}`} className="rounded-3xl border border-amber-100 bg-amber-50/60 p-4">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-xs font-black uppercase text-amber-700">{item.lesson}</p>
                <h3 className="truncate text-lg font-black text-slate-950">{item.topic}</h3>
                <p className="mt-1 text-sm font-bold text-slate-500">Başarı: %{item.success} · Yanlış: {item.wrong}</p>
                <p className="mt-2 text-sm font-bold leading-6 text-slate-600">{item.reason || "Son testte kavram sorularında hata yaptın."}</p>
              </div>
              <button type="button" onClick={() => onPractice(item)} className="button-pop min-h-11 shrink-0 rounded-2xl bg-slate-950 px-3 py-2 text-sm font-black text-white">Test Çöz</button>
            </div>
            <ProgressBar value={item.success} className="mt-3 h-2.5" />
          </div>
        )) : <EmptyState title="Harika!" detail="Şu an belirgin zayıf konu görünmüyor." action="Yeni Test Çöz" onClick={() => onPractice({ topicId: "mixed" })} />}
      </div>
    </section>
  );
}

function DerslitSuggestionCard({ focus, weakTopic, onTest, onPlan }) {
  const target = weakTopic || { lesson: focus.topic.subjectId, topic: focus.topic.name, success: focus.mastery };
  return (
    <article className="kk-dashboard-card kk-derslit-card rounded-[2rem] p-5 text-white md:p-6">
      <CardTitle icon={Brain} eyebrow="Derslit öneriyor" title="Bugünkü en iyi hamle" dark />
      <div className="kk-derslit-focus-grid mt-5 grid gap-3 sm:grid-cols-2">
        <div className="rounded-3xl border border-white/15 bg-white/10 p-4">
          <p className="text-xs font-black uppercase text-white/60">Önerilen ders</p>
          <p className="mt-1 truncate text-xl font-black text-white">{target.lesson}</p>
        </div>
        <div className="rounded-3xl border border-white/15 bg-white/10 p-4">
          <p className="text-xs font-black uppercase text-white/60">Önerilen konu</p>
          <p className="mt-1 truncate text-xl font-black text-white">{target.topic}</p>
        </div>
      </div>
      <p className="mt-5 text-base font-bold leading-7 text-white/82">
        Bugün {target.lesson} dersinde {target.topic} konusundan 15 soru çözmeni öneriyorum. Son analizde bu konuda başarı oranın %{target.success}.
      </p>
      <div className="mt-5 flex flex-col gap-2 sm:flex-row">
        <button type="button" onClick={onTest} className="button-pop min-h-11 flex-1 rounded-2xl bg-white px-4 py-3 font-black text-slate-950">Önerilen Teste Git</button>
        <button type="button" onClick={onPlan} className="button-pop min-h-11 flex-1 rounded-2xl border border-white/20 bg-white/12 px-4 py-3 font-black text-white">Çalışma Planı Oluştur</button>
      </div>
    </article>
  );
}

function QuickTestLaunchCard({ focus, weakTopic, onTest, onVideo, onSummary, onCoach }) {
  const items = [
    { title: "Test Çöz", detail: weakTopic?.topic || focus.topic.name, icon: Target, onClick: onTest },
    { title: "Video İzle", detail: "Konu anlatımı", icon: Video, onClick: onVideo },
    { title: "Özet Oku", detail: focus.topic.name, icon: BookOpen, onClick: onSummary },
    { title: "Derslit'e Sor", detail: "AI koç desteği", icon: Brain, onClick: onCoach },
  ];
  return (
    <section className="kk-dashboard-card kk-quick-launch-card rounded-[2rem] p-5 md:p-6">
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <CardTitle icon={Rocket} eyebrow="Hızlı erişim" title="Bugün nereden başlayacağını seç" detail="Tek dokunuşla test, video, özet veya Derslit akışına geç." />
        <button type="button" onClick={onTest} className="button-pop primary-button min-h-11 rounded-2xl px-5 font-black text-white">Hemen Başla</button>
      </div>
      <div className="mt-5 grid gap-3 md:grid-cols-4">
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <button key={item.title} type="button" onClick={item.onClick} className="kk-quick-launch-option button-pop">
              <span><Icon size={18} /></span>
              <strong>{item.title}</strong>
              <small>{item.detail}</small>
            </button>
          );
        })}
      </div>
    </section>
  );
}

function StreakCard({ game, onStart }) {
  const days = weekDaysFromMonday();
  const activeDates = new Set(game.state.activeDates || []);
  const todayActive = activeDates.has(localDateKey(new Date())) || (game.state.dailyCompleted || 0) > 0;
  return (
    <section className="kk-dashboard-card rounded-[2rem] p-5">
      <CardTitle icon={Flame} eyebrow="Günlük seri" title={`${game.state.streak || 0} günlük seri`} />
      <p className="mt-2 text-sm font-bold text-slate-500">{todayActive ? "Bugün seri korundu" : "Serini korumak için bugün bir test çöz"}</p>
      <div className="mt-4 grid grid-cols-7 gap-1.5">
        {days.map((day) => {
          const active = activeDates.has(day.key);
          return (
            <div key={day.key} className={`grid min-h-14 place-items-center rounded-2xl text-center text-[0.68rem] font-black ${active ? "bg-emerald-100 text-emerald-700" : day.today ? "bg-blue-600 text-white" : "bg-slate-100 text-slate-400"}`}>
              <span>{day.label}</span>
              {active ? <Check size={14} /> : day.today ? <span>Bugün</span> : <span>-</span>}
            </div>
          );
        })}
      </div>
      {!todayActive ? <button type="button" onClick={onStart} className="button-pop mt-4 min-h-11 w-full rounded-2xl bg-slate-950 px-4 py-3 font-black text-white">Seriyi Koru</button> : null}
    </section>
  );
}

function RecentTestsCard({ tests, onOpen }) {
  return (
    <section className="kk-dashboard-card rounded-[2rem] p-5 md:p-6">
      <CardTitle icon={LineChart} eyebrow="Son çözülen testler" title="Test geçmişin" />
      <div className="mt-5 space-y-3">
        {tests.length ? tests.map((test) => (
          <div key={`${test.lesson}-${test.topic}-${test.date}`} className="grid gap-3 rounded-3xl border border-slate-100 bg-white/76 p-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
            <div className="min-w-0">
              <p className="text-xs font-black uppercase text-blue-600">{test.lesson}</p>
              <h3 className="truncate text-lg font-black text-slate-950">{test.topic}</h3>
              <p className="mt-1 text-sm font-bold text-slate-500">{test.correct} doğru / {test.wrong} yanlış · %{test.percent} başarı · {test.date}</p>
            </div>
            <button type="button" onClick={() => onOpen(test)} className="button-pop min-h-11 rounded-2xl bg-blue-50 px-4 py-2 font-black text-blue-700">Sonucu Gör</button>
          </div>
        )) : <EmptyState title="Henüz test çözmedin" detail="İlk testini çözerek analizini oluşturmaya başla." action="Teste Başla" onClick={() => onOpen({ resultPath: "/app/tests" })} />}
      </div>
    </section>
  );
}

function LeagueMiniCard({ game, league, leagueProgress, onOpen }) {
  const rankNumber = Number(league.rank);
  const hasRank = Number.isFinite(rankNumber) && rankNumber > 0;
  const message = league.loading
    ? "Lig verilerin yükleniyor."
    : !hasRank
      ? "Lig verilerin hazırlanıyor."
      : rankNumber === 1
        ? "Harika! Şu an ligin zirvesindesin."
        : league.nextGap > 0
          ? `Bir üst sıraya geçmek için ${league.nextGap} XP kaldı.`
          : "Sıralaman güncel. Yeni XP ile yerini koru.";
  return (
    <section className="kk-dashboard-card rounded-[2rem] p-5">
      <div className="flex items-center gap-3">
        <ProfilePhoto game={game} size="md" editable={false} />
        <div className="min-w-0">
          <p className="truncate text-lg font-black text-slate-950">{league.tier}</p>
          <p className="truncate text-sm font-bold text-slate-500">@{String(game.state.username || game.state.profileLink || "ogrenci").replace("@", "")}</p>
        </div>
      </div>
      {league.loading ? (
        <div className="mt-4 space-y-3">
          <SkeletonLine />
          <SkeletonLine className="w-2/3" />
        </div>
      ) : (
        <>
          <div className="mt-4 grid grid-cols-2 gap-2">
            <Metric label="Sıra" value={hasRank ? `#${league.rank}` : "Hazırlanıyor"} />
            <Metric label="Haftalık XP" value={league.weeklyXp || 0} />
          </div>
          <div className="kk-league-progress-shell mt-4 rounded-2xl bg-slate-50 p-3">
            <div className="flex items-center justify-between text-xs font-black uppercase text-slate-400">
              <span>{leagueProgress.current}</span>
              <span>{leagueProgress.next}</span>
            </div>
            <ProgressBar value={leagueProgress.percent} className="mt-2 h-3" />
            <p className="mt-2 text-xs font-black text-slate-500">{leagueProgress.remaining > 0 ? `Sonraki lige ${leagueProgress.remaining} XP kaldı` : "Bu ligin üst sınırındasın"}</p>
          </div>
          <p className="mt-3 text-sm font-bold leading-6 text-slate-500">{message}</p>
        </>
      )}
      <button type="button" onClick={onOpen} className="button-pop mt-4 min-h-11 w-full rounded-2xl bg-slate-950 px-4 py-3 font-black text-white">Lige Git</button>
    </section>
  );
}

function WeeklyProgressChart({ data }) {
  const max = Math.max(...data.map((item) => item.value), 1);
  const total = data.reduce((sum, item) => sum + item.value, 0);
  const average = Math.round(total / data.length);
  return (
    <section className="kk-dashboard-card rounded-[2rem] p-5 md:p-6">
      <CardTitle icon={BarChart3} eyebrow="Haftalık ilerleme" title="Son 7 gün" />
      <div className="mt-5 flex h-44 items-end gap-2 rounded-3xl border border-slate-100 bg-white/58 p-3">
        {data.map((item) => {
          const height = item.value ? Math.max(12, Math.round((item.value / max) * 100)) : 4;
          return (
            <div key={item.day} className="flex h-full flex-1 flex-col items-center justify-end gap-2">
              <span className="text-[11px] font-black text-slate-500">{item.value}</span>
              <div className="kk-chart-bar w-full rounded-t-2xl bg-gradient-to-t from-blue-700 via-cyan-400 to-sky-300" style={{ height: `${height}%` }} title={`${item.day}: ${item.value} soru`} />
              <span className="text-xs font-black text-slate-400">{item.day}</span>
            </div>
          );
        })}
      </div>
      <div className="mt-4 grid grid-cols-2 gap-3">
        <Metric label="Toplam soru" value={total} />
        <Metric label="Günlük ort." value={average} />
      </div>
    </section>
  );
}

function StudyFlowCard({ steps, onOpen }) {
  return (
    <section className="kk-dashboard-card rounded-[2rem] p-5 md:p-6">
      <CardTitle icon={CalendarCheck} eyebrow="Bugünkü çalışma akışın" title="Şimdi ne yapacağın belli" />
      <div className="mt-5 space-y-3">
        {steps.map((step, index) => (
          <button key={`${step.lesson}-${step.title}`} type="button" onClick={() => onOpen(step)} className="button-pop flex w-full items-center gap-3 rounded-3xl border border-slate-100 bg-white/76 p-4 text-left">
            <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-2xl text-sm font-black ${step.status === "tamamlandi" ? "bg-emerald-100 text-emerald-700" : step.status === "devam" ? "bg-blue-100 text-blue-700" : "bg-slate-100 text-slate-500"}`}>{index + 1}</span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-black text-blue-600">{step.lesson} · {step.minutes} dk</p>
              <h3 className="truncate font-black text-slate-950">{step.title}</h3>
              <p className="truncate text-sm font-bold text-slate-500">{step.detail}</p>
            </div>
            <ChevronRight size={18} className="shrink-0 text-slate-400" />
          </button>
        ))}
      </div>
    </section>
  );
}

function QuickStatsCard({ game, dailyPercent, weeklySolved, averageSuccess, strongestSubject, weakestSubject }) {
  return (
    <section className="kk-dashboard-card rounded-[2rem] p-5">
      <CardTitle icon={Trophy} eyebrow="Özet" title="Durumun" />
      <div className="mt-4 grid gap-2 sm:grid-cols-2 xl:grid-cols-1">
        <Metric label="Toplam XP" value={game.state.xp || 0} />
        <Metric label="Coin" value={game.state.coins || 0} />
        <Metric label="Günlük hedef" value={`%${dailyPercent}`} />
        <Metric label="Bu hafta" value={`${weeklySolved} soru`} />
        <Metric label="Ortalama başarı" value={`%${averageSuccess}`} />
      </div>
      <div className="kk-insight-grid mt-3 grid gap-2">
        <Metric label="En güçlü ders" value={strongestSubject?.name || "Hazırlanıyor"} />
        <Metric label="Odak ders" value={weakestSubject?.name || "Hazırlanıyor"} />
      </div>
      <div className="mt-4 rounded-2xl bg-slate-50 p-3">
        <div className="flex items-center justify-between text-xs font-black uppercase text-slate-400">
          <span>Günlük tempo</span>
          <span>%{dailyPercent}</span>
        </div>
        <ProgressBar value={dailyPercent} className="mt-2 h-3" />
      </div>
    </section>
  );
}

function LgsCountdownCard() {
  const target = new Date("2026-06-14T09:30:00+03:00");
  const days = Math.max(0, Math.ceil((target.getTime() - Date.now()) / 86400000));
  return (
    <section className="kk-dashboard-card rounded-[2rem] p-5">
      <CardTitle icon={Clock3} eyebrow="LGS geri sayım" title={days ? `${days} gün kaldı` : "Sınav günü"} />
      <p className="mt-3 text-sm font-bold leading-6 text-slate-500">Bugünün hedefini tamamla; son tekrar temposu küçük ama düzenli adımlarla korunur.</p>
    </section>
  );
}

function QuickTestCard({ focus, onStart }) {
  return (
    <section className="kk-dashboard-card rounded-[2rem] p-5">
      <CardTitle icon={Rocket} eyebrow="Hızlı test" title="10 soru başlat" />
      <p className="mt-3 text-sm font-bold leading-6 text-slate-500">Odak konu: <span className="text-blue-700">{focus.topic.name}</span></p>
      <button type="button" onClick={onStart} className="button-pop mt-4 min-h-11 w-full rounded-2xl bg-blue-600 px-4 py-3 font-black text-white">Hemen Başla</button>
    </section>
  );
}

function WeeklyTargetCard({ weeklySolved, target }) {
  const progress = Math.min(100, Math.round((weeklySolved / target) * 100));
  return (
    <section className="kk-dashboard-card rounded-[2rem] p-5">
      <CardTitle icon={Target} eyebrow="Haftalık hedef" title={`${weeklySolved}/${target} soru`} />
      <ProgressBar value={progress} className="mt-4 h-3" />
      <p className="mt-3 text-sm font-bold text-slate-500">Hedefin %{progress} tamamlandı.</p>
    </section>
  );
}

function DerslitMiniMessageCard({ focus, weakTopic }) {
  const topic = weakTopic?.topic || focus.topic.name;
  return (
    <section className="kk-dashboard-card rounded-[2rem] p-5">
      <CardTitle icon={MessageCircle} eyebrow="Derslit mesajı" title="Günün notu" />
      <p className="mt-3 text-sm font-bold leading-6 text-slate-500">Bugün en verimli hamle: {topic} konusunu kısa testle pekiştir.</p>
    </section>
  );
}

function CardTitle({ icon: Icon, eyebrow, title, detail, dark = false }) {
  return (
    <div className="flex items-start gap-3">
      <div className={`grid h-11 w-11 shrink-0 place-items-center rounded-2xl ${dark ? "bg-white/14 text-cyan-100" : "bg-blue-50 text-blue-700"}`}>
        <Icon size={21} />
      </div>
      <div className="min-w-0">
        <p className={`text-xs font-black uppercase ${dark ? "text-cyan-100" : "text-blue-600"}`}>{eyebrow}</p>
        <h2 className={`truncate text-2xl font-black ${dark ? "text-white" : "text-slate-950"}`}>{title}</h2>
        {detail ? <p className={`mt-1 text-sm font-bold ${dark ? "text-white/70" : "text-slate-500"}`}>{detail}</p> : null}
      </div>
    </div>
  );
}

function Metric({ label, value }) {
  return (
    <div className="rounded-2xl bg-slate-50 p-3">
      <p className="text-xs font-black uppercase text-slate-400">{label}</p>
      <p className="mt-1 truncate text-xl font-black text-slate-950">{value}</p>
    </div>
  );
}

function ProgressBar({ value, className = "h-3" }) {
  return (
    <div className={`${className} overflow-hidden rounded-full bg-slate-100`}>
      <div className="h-full rounded-full bg-gradient-to-r from-blue-600 via-cyan-400 to-violet-500 transition-all duration-700" style={{ width: `${Math.max(0, Math.min(100, value))}%` }} />
    </div>
  );
}

function EmptyState({ title, detail, action, onClick }) {
  return (
    <div className="rounded-3xl border border-dashed border-slate-200 bg-white/70 p-5 text-center">
      <Sparkles className="mx-auto text-blue-600" size={28} />
      <h3 className="mt-3 text-xl font-black text-slate-950">{title}</h3>
      <p className="mt-1 text-sm font-bold text-slate-500">{detail}</p>
      <button type="button" onClick={onClick} className="button-pop mt-4 min-h-11 rounded-2xl bg-slate-950 px-4 py-3 font-black text-white">{action}</button>
    </div>
  );
}

function SkeletonLine({ className = "w-full" }) {
  return <div className={`kk-skeleton-line h-4 rounded-full ${className}`} />;
}

function subjectIconTone(index) {
  const tones = [
    "bg-gradient-to-br from-blue-700 to-cyan-500 shadow-blue-500/20",
    "bg-gradient-to-br from-slate-900 to-blue-700 shadow-slate-500/20",
    "bg-gradient-to-br from-emerald-600 to-teal-500 shadow-emerald-500/20",
    "bg-gradient-to-br from-amber-500 to-orange-600 shadow-amber-500/20",
    "bg-gradient-to-br from-violet-600 to-fuchsia-500 shadow-violet-500/20",
  ];
  return tones[index % tones.length];
}

const MemoWelcomeHeader = memo(WelcomeHeader);
const MemoDailyGoalCard = memo(DailyGoalCard);
const MemoSubjectProgressGrid = memo(SubjectProgressGrid);
const MemoWeakTopicsCard = memo(WeakTopicsCard);
const MemoDerslitSuggestionCard = memo(DerslitSuggestionCard);
const MemoQuickTestLaunchCard = memo(QuickTestLaunchCard);
const MemoStreakCard = memo(StreakCard);
const MemoRecentTestsCard = memo(RecentTestsCard);
const MemoLeagueMiniCard = memo(LeagueMiniCard);
const MemoWeeklyProgressChart = memo(WeeklyProgressChart);
const MemoStudyFlowCard = memo(StudyFlowCard);
const MemoQuickStatsCard = memo(QuickStatsCard);
const MemoLgsCountdownCard = memo(LgsCountdownCard);
const MemoQuickTestCard = memo(QuickTestCard);
const MemoWeeklyTargetCard = memo(WeeklyTargetCard);
const MemoDerslitMiniMessageCard = memo(DerslitMiniMessageCard);

function buildSubjectProgress(state) {
  if (Array.isArray(state.subjectProgress) && state.subjectProgress.length) {
    return state.subjectProgress.slice(0, 5).map((row, index) => ({
      id: row.subject || `subject-${index}`,
      name: row.subject || "LGS",
      icon: (row.subject || "LGS").slice(0, 1).toLocaleUpperCase("tr"),
      progress: Math.max(0, Math.min(100, Number(row.completion_percent || 0))),
      lastTopic: row.last_topic || "Yeni konu",
      topicId: row.last_topic_id || row.last_topic || "mixed",
    }));
  }
  return dashboardSubjects.map((subject) => {
    const subjectTopics = topics.filter((topic) => topic.subjectId === subject.id);
    const realValues = subjectTopics.map((topic) => topicProgress(state, topic.id)).filter((value) => value > 0);
    const progress = realValues.length ? Math.round(realValues.reduce((sum, value) => sum + value, 0) / realValues.length) : subject.progress;
    const last = subjectTopics.find((topic) => topicProgress(state, topic.id) < 100) || subjectTopics[0];
    return { ...subject, progress, lastTopic: last?.name || subject.lastTopic, topicId: last?.id || subject.topicId };
  });
}

function buildWeakTopics(state, focus) {
  if (Array.isArray(state.weakTopics) && state.weakTopics.length) {
    return state.weakTopics.map((row) => ({
      lesson: row.subject || "LGS",
      topic: row.topic || focus.topic.name,
      topicId: row.topic_id || focus.topic.id,
      success: Math.max(0, Math.min(79, Number(row.success_percent || 0))),
      wrong: Math.max(1, Number(row.wrong_count || 1)),
      reason: row.reason || "Son testte bu konuda başarı oranın %80 altında kaldı.",
    })).slice(0, 4);
  }
  const fromWrongs = (state.wrongs || []).slice(0, 6).reduce((items, wrong) => {
    const topicId = wrong.topicId || focus.topic.id;
    if (items.some((item) => item.topicId === topicId)) return items;
    const progress = Math.min(79, Math.max(35, topicProgress(state, topicId) || 62));
    items.push({ lesson: wrong.lesson || "LGS", topic: wrong.topic || focus.topic.name, topicId, success: progress, wrong: Math.max(1, (state.wrongs || []).filter((item) => (item.topicId || focus.topic.id) === topicId).length) });
    return items;
  }, []);
  return (fromWrongs.length ? fromWrongs : dashboardWeakTopics).filter((item) => Number(item.success) < 80).slice(0, 4);
}

function buildRecentTests(state) {
  if (Array.isArray(state.testResults) && state.testResults.length) {
    return state.testResults.slice(0, 5).map((test) => ({
      lesson: test.lesson || "LGS",
      topic: test.topic || "Hızlı test",
      correct: test.correct || 0,
      wrong: test.wrong || 0,
      percent: test.percent || 0,
      date: test.createdAt ? new Date(test.createdAt).toLocaleDateString("tr-TR", { day: "2-digit", month: "short" }) : "Son test",
      resultPath: test.resultPath || "/app/results",
    }));
  }
  const last = state.lastResult;
  if (!last) return [];
  return [
    {
      lesson: last.lesson || "LGS",
      topic: last.topic || last.topicName || "Son test",
      correct: last.correct || 0,
      wrong: last.wrong || Math.max(0, (last.total || 0) - (last.correct || 0)),
      percent: last.percent || 0,
      date: "Son test",
      resultPath: "/app/results",
    },
  ];
}

function buildWeeklyData(state) {
  const activity = Array.isArray(state.weeklyActivity) && state.weeklyActivity.length === 7 ? state.weeklyActivity : [];
  if (!activity.some(Boolean)) return dashboardWeeklyQuestions.map((item) => ({ ...item, value: 0 }));
  const labels = ["Pzt", "Sal", "Çar", "Per", "Cum", "Cmt", "Paz"];
  return labels.map((day, index) => ({ day, value: Math.max(0, Number(activity[index] || 0)) }));
}

function buildStudyFlow(route, focus) {
  const first = dashboardStudyFlow[0];
  return [
    { ...first, lesson: route.focusLesson || first.lesson, title: `${route.focusTopic?.name || focus.topic.name} tekrarı`, path: `/app/lesson/${route.focusTopic?.id || focus.topic.id}/mini-anlatim` },
    ...dashboardStudyFlow.slice(1),
  ];
}

function buildContinueTarget(state, route, focus) {
  const lastResult = state.lastResult || {};
  if (lastResult.topicId) {
    return { label: `${lastResult.topic || lastResult.topicName || "Son test"} tekrar testi`, path: `/app/quiz/${lastResult.topicId}?count=10&difficulty=all` };
  }
  const lastVideo = state.lastVideo || state.lastWatchedVideo;
  if (lastVideo?.topicId) {
    return { label: `${lastVideo.topic || "Son video"} sonrası mini test`, path: `/app/quiz/${lastVideo.topicId}?count=5&difficulty=all` };
  }
  const topic = route.focusTopic || focus.topic;
  return { label: `${topic.name} konu tekrarı`, path: `/app/lesson/${topic.id}/mini-anlatim` };
}

function getLeagueProgress(xp = 0) {
  const value = Math.max(0, Number(xp) || 0);
  const tiers = [
    { name: "Bronz Lig", min: 0, next: 500, nextName: "Gümüş Lig" },
    { name: "Gümüş Lig", min: 500, next: 1200, nextName: "Altın Lig" },
    { name: "Altın Lig", min: 1200, next: 2400, nextName: "Elmas Lig" },
    { name: "Elmas Lig", min: 2400, next: 3000, nextName: "Elmas+" },
  ];
  const tier = tiers.reduce((current, item) => (value >= item.min ? item : current), tiers[0]);
  const span = Math.max(1, tier.next - tier.min);
  const percent = Math.min(100, Math.round(((value - tier.min) / span) * 100));
  return {
    current: tier.name,
    next: tier.nextName,
    percent,
    remaining: Math.max(0, tier.next - value),
  };
}

function leagueNameForXp(xp = 0) {
  const value = Number(xp) || 0;
  if (value >= 2400) return "Elmas Lig";
  if (value >= 1200) return "Altın Lig";
  if (value >= 500) return "Gümüş Lig";
  return "Bronz Lig";
}

function localDateKey(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function weekDaysFromMonday() {
  const today = new Date();
  const monday = new Date(today);
  const day = today.getDay() || 7;
  monday.setDate(today.getDate() - day + 1);
  return ["Pzt", "Sal", "Çar", "Per", "Cum", "Cmt", "Paz"].map((label, index) => {
    const date = new Date(monday);
    date.setDate(monday.getDate() + index);
    return { label, key: localDateKey(date), today: localDateKey(date) === localDateKey(today) };
  });
}
