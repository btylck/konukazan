import {
  BarChart3,
  BookOpen,
  Bot,
  Calculator,
  CalendarCheck,
  ClipboardCheck,
  FlaskConical,
  Flame,
  Languages,
  Landmark,
  Lightbulb,
  Target,
  Timer,
  Trophy,
  Video,
} from "lucide-react";
import { memo, useCallback, useMemo } from "react";
import { useNavigate, useOutletContext } from "react-router-dom";
import { EmptyState, LessonCard, MobileShell, ProgressCard, StatCard, TaskCard } from "../../components/mobile/MobileCards";
import { dashboardSubjects, dashboardWeakTopics } from "../../data/dashboardMock";
import { topics } from "../../data/topics";
import { buildDailyLearningRoute, getAdaptiveFocus } from "../../engine/learningEngine";
import { studentDisplayName } from "../../utils/displayName";
import { topicProgress } from "../../utils/progress";

function useGame() {
  return useOutletContext();
}

export function KonuKazanDashboard() {
  const game = useGame();
  const navigate = useNavigate();
  const focus = useMemo(() => getAdaptiveFocus(game.state), [game.state]);
  const route = useMemo(() => buildDailyLearningRoute(game.state), [game.state]);
  const subjects = useMemo(() => buildSubjectProgress(game.state), [game.state]);
  const weakTopics = useMemo(() => buildWeakTopics(game.state, focus), [game.state, focus]);
  const weakTopic = weakTopics[0];
  const recentTests = useMemo(() => buildRecentTests(game.state), [game.state]);
  const continueTarget = useMemo(() => buildContinueTarget(game.state, route, focus), [game.state, route, focus]);
  const todayPlan = useMemo(() => buildTodayPlan(game.state, route, focus, weakTopic, continueTarget), [game.state, route, focus, weakTopic, continueTarget]);
  const stats = useMemo(() => buildDashboardStats(game.state, subjects), [game.state, subjects]);
  const activities = useMemo(() => buildActivities(recentTests, todayPlan, weakTopic), [recentTests, todayPlan, weakTopic]);
  const weekly = useMemo(() => buildWeeklySummary(game.state, recentTests), [game.state, recentTests]);
  const displayName = studentDisplayName(game.state, "Öğrenci");

  const openRoute = useCallback(() => navigate(todayPlan.path), [navigate, todayPlan.path]);
  const openVideo = useCallback(() => navigate("/app/videos"), [navigate]);
  const openMiniTest = useCallback(() => navigate(`/app/quiz/${todayPlan.topicId}?count=10&difficulty=all`), [navigate, todayPlan.topicId]);
  const openNotes = useCallback(() => navigate(`/app/lesson/${todayPlan.topicId}/mini-anlatim`), [navigate, todayPlan.topicId]);
  const openDerslit = useCallback(() => navigate("/app/coach"), [navigate]);
  const openSubject = useCallback((subject) => navigate(`/app/topic/${subject.topicId}`), [navigate]);
  const openActivities = useCallback(() => navigate("/app/results"), [navigate]);
  const openWeakTopic = useCallback((topicId) => navigate(`/app/quiz/${topicId}?count=10&difficulty=all`), [navigate]);

  return (
    <MobileShell className="kk-study-desk">
      <div className="kk-study-desk-shell">
        <MemoHero name={displayName} stats={stats} plan={todayPlan} />
        <main className="kk-mobile-priority-grid">
          <MemoTodayRouteCard plan={todayPlan} progress={stats.dailyProgress} onStart={openRoute} onVideo={openVideo} onMiniTest={openMiniTest} onNotes={openNotes} />
          <MemoDerslitPanel weakTopic={weakTopic} plan={todayPlan} onApply={openDerslit} />
        </main>
        <MemoTasksPanel plan={todayPlan} onNotes={openNotes} onMiniTest={openMiniTest} onDerslit={openDerslit} />
        <MemoWeakTopicsPanel weakTopics={weakTopics} onOpen={openWeakTopic} />
        <MemoSubjectsPanel subjects={subjects} onOpen={openSubject} />
        <MemoActivitiesPanel activities={activities} recentTests={recentTests} onOpenAll={openActivities} />
        <MemoWeeklyPanel weekly={weekly} />
      </div>
    </MobileShell>
  );
}

function Hero({ name, stats, plan }) {
  const visibleStats = stats.cards.slice(0, 3);

  return (
    <header className="kk-mobile-hero">
      <div>
        <p className="kk-mobile-kicker">Bugünkü LGS rotan</p>
        <h1>Merhaba {name}</h1>
        <p>{plan.topic} konusunu bitir, 10 soruluk mini testle pekiştir ve eksiklerini Derslit ile kapat.</p>
      </div>
      <div className="kk-mobile-hero-stats" aria-label="Özet durum">
        {visibleStats.map((item) => (
          <StatCard key={item.label} icon={item.icon} label={item.label} value={item.value} detail={item.detail} tone={item.tone} />
        ))}
      </div>
    </header>
  );
}

function TodayRouteCard({ plan, progress, onStart, onVideo, onMiniTest, onNotes }) {
  return (
    <section className="kk-mobile-route-card">
      <ProgressCard
        kicker="Bugünün görevi"
        title={`${plan.lesson}: ${plan.topic}`}
        description={plan.reason}
        progress={progress}
        meta={`${plan.minutes} dk · 10 soru`}
        actionLabel="Çalışmaya Başla"
        onAction={onStart}
        icon={Target}
      />
      <div className="kk-mobile-quick-actions" aria-label="Hızlı çalışma seçenekleri">
        <button type="button" onClick={onMiniTest}>Mini Test</button>
        <button type="button" onClick={onVideo}>Video</button>
        <button type="button" onClick={onNotes}>Konu Notu</button>
      </div>
    </section>
  );
}

function DerslitPanel({ weakTopic, plan, onApply }) {
  const topic = weakTopic?.topic || plan.topic;
  const reason = weakTopic
    ? `Son çalışmalarda ${topic} konusundaki başarı oranın %${weakTopic.success}.`
    : `${topic} bugünkü rotada en verimli başlangıç noktası.`;
  return (
    <ProgressCard
      kicker="Derslit önerisi"
      title={topic}
      description={`${reason} Sonraki adım: ${plan.miniTest}.`}
      progress={weakTopic?.success || 68}
      meta="Öncelikli eksik konu"
      actionLabel="Derslit'e Sor"
      onAction={onApply}
      icon={Bot}
    />
  );
}

function TasksPanel({ plan, onNotes, onMiniTest, onDerslit }) {
  const actions = [onNotes, onMiniTest, onDerslit];
  const meta = [`${Math.max(6, plan.minutes - 10)} dk`, "10 soru", "Analiz"];

  return (
    <section className="kk-mobile-section">
      <SectionHead kicker="Checklist" title="Bugünün çalışma akışı" />
      <div className="kk-mobile-task-list">
        {plan.steps.map((step, index) => (
          <TaskCard
            key={step.title}
            index={index + 1}
            title={step.title}
            detail={step.detail}
            meta={meta[index]}
            icon={index === 1 ? Target : index === 2 ? Bot : BookOpen}
            onClick={actions[index]}
          />
        ))}
      </div>
    </section>
  );
}

function SubjectsPanel({ subjects, onOpen }) {
  return (
    <section className="kk-mobile-section">
      <SectionHead kicker="Derslere hızlı giriş" title="Kaldığın yerden devam et" />
      <div className="kk-mobile-lesson-grid">
        {subjects.map((subject) => (
          <LessonCard key={subject.id} subject={subject} onOpen={onOpen} />
        ))}
      </div>
    </section>
  );
}

function WeakTopicsPanel({ weakTopics, onOpen }) {
  if (!weakTopics.length) {
    return (
      <EmptyState
        title="Eksik konu görünmüyor"
        body="Yeni bir mini test çözdüğünde Derslit eksik konuları burada önceliklendirir."
        actionLabel="Mini Test Çöz"
        onAction={() => onOpen("mixed")}
      />
    );
  }

  return (
    <section className="kk-mobile-section">
      <SectionHead kicker="Eksik konular" title="Önce burayı toparla" />
      <div className="kk-mobile-weak-list">
        {weakTopics.slice(0, 3).map((item) => (
          <button key={`${item.lesson}-${item.topic}`} type="button" className="kk-mobile-weak-card" onClick={() => onOpen(item.topicId)}>
            <div>
              <span>{item.lesson}</span>
              <strong>{item.topic}</strong>
            </div>
            <small>%{item.success}</small>
            <i aria-hidden="true"><b style={{ width: `${item.success}%` }} /></i>
          </button>
        ))}
      </div>
    </section>
  );
}

function ActivitiesPanel({ activities, recentTests, onOpenAll }) {
  const lastTest = recentTests[0];

  return (
    <section className="kk-mobile-section">
      <SectionHead kicker="Son durum" title="Son çözülen test" action={<button type="button" onClick={onOpenAll}>Tümünü gör</button>} />
      {lastTest ? (
        <article className="kk-mobile-last-test kk-mobile-card">
          <span><ClipboardCheck size={18} /></span>
          <div>
            <p>{lastTest.lesson}</p>
            <h3>{lastTest.title}</h3>
            <small>{lastTest.correct} doğru · {lastTest.wrong} yanlış · {lastTest.date}</small>
          </div>
          <strong>%{lastTest.percent}</strong>
        </article>
      ) : (
        <EmptyState title="Henüz test sonucu yok" body="İlk mini testini çözdüğünde başarı oranı ve eksikler burada görünür." actionLabel="Testlere Git" onAction={onOpenAll} />
      )}
      <div className="kk-mobile-activity-strip">
        {activities.slice(0, 3).map((item, index) => {
          const Icon = item.icon;
          return (
            <article key={`${item.title}-${index}`}>
              <span>{Icon ? <Icon size={16} /> : index + 1}</span>
            <div>
              <strong>{item.title}</strong>
                <p>{item.meta}</p>
            </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}

function WeeklyPanel({ weekly }) {
  return (
    <section className="kk-mobile-section">
      <SectionHead kicker="Haftalık ilerleme" title="Çalışma ritmin" />
      <div className="kk-mobile-weekly-grid">
        {weekly.map((item) => (
          <article key={item.label}>
            <span>{item.label}</span>
            <strong>{item.value}</strong>
            <small>{item.detail}</small>
            <i aria-hidden="true"><b style={{ width: `${item.percent}%` }} /></i>
          </article>
        ))}
      </div>
    </section>
  );
}

function SectionHead({ kicker, title, action }) {
  return (
    <div className="kk-mobile-section-head">
      <div>
        <p className="kk-mobile-kicker">{kicker}</p>
        <h2>{title}</h2>
      </div>
      {action}
    </div>
  );
}

const MemoHero = memo(Hero);
const MemoTodayRouteCard = memo(TodayRouteCard);
const MemoDerslitPanel = memo(DerslitPanel);
const MemoTasksPanel = memo(TasksPanel);
const MemoSubjectsPanel = memo(SubjectsPanel);
const MemoWeakTopicsPanel = memo(WeakTopicsPanel);
const MemoActivitiesPanel = memo(ActivitiesPanel);
const MemoWeeklyPanel = memo(WeeklyPanel);

function buildTodayPlan(state, route, focus, weakTopic, continueTarget) {
  const subject = subjectsById(route.focusLessonId || focus.topic.subjectId) || subjectFromTopic(route.focusTopic?.id || focus.topic.id);
  const lesson = readableLessonName(weakTopic?.lesson || subject?.name || route.focusLesson || "Türkçe");
  const topic = weakTopic?.topic || route.focusTopic?.name || focus.topic.name;
  const topicId = weakTopic?.topicId || route.focusTopic?.id || focus.topic.id || continueTarget.path.split("/").pop() || "mixed";
  const minutes = Math.max(12, Math.min(28, Number(route.estimatedMinutes || focus.topic.minutes || 18)));
  return {
    lesson,
    topic,
    topicId,
    minutes,
    path: continueTarget.path || `/app/quiz/${topicId}?count=10&difficulty=all`,
    miniTest: "10 soruluk odak testi",
    video: `${topic} kısa anlatım`,
    reason: weakTopic ? "Zorlandığın konudan başlayıp hızlı bir mini testle pekiştir." : "Bugün en yüksek verim alacağın kısa çalışma adımı burada.",
    steps: [
      { title: "Kısa konu tekrarı", detail: `${topic} için 8 dakikalık hızlı hazırlık` },
      { title: "10 soruluk mini test", detail: "Zamanı kısa, odak seviyesi yüksek" },
      { title: "Yanlış analizi ve video", detail: "Eksik kalan noktayı Derslit ile kapat" },
    ],
  };
}

function buildDashboardStats(state, subjects) {
  const dailyGoal = Math.max(1, Number(state.dailyGoal || 40));
  const solvedToday = Math.min(dailyGoal, Math.max(Number(state.solvedToday || 0), Number(state.dailyCompleted || 0) * 8));
  const dailyProgress = Math.round((solvedToday / dailyGoal) * 100);
  const completedTopics = subjects.filter((subject) => subject.progress >= 100).length;
  const xp = Number(state.xp || 0);
  return {
    xp,
    streak: Number(state.streak || 0),
    level: leagueNameForXp(xp),
    dailyProgress,
    cards: [
      { icon: Target, label: "Günlük hedef", value: `${solvedToday}/${dailyGoal}`, detail: `%${dailyProgress} tamamlandı`, tone: "blue" },
      { icon: Trophy, label: "XP", value: xp, detail: leagueNameForXp(xp), tone: "violet" },
      { icon: Flame, label: "Seri", value: `${Number(state.streak || 0)} gün`, detail: "Düzenli çalışma", tone: "orange" },
      { icon: Trophy, label: "Lig", value: leagueNameForXp(xp), detail: `${Math.max(0, 1200 - xp)} XP sonraki lige`, tone: "navy" },
      { icon: BarChart3, label: "Çözülen soru", value: Number(state.solvedQuestions || 0), detail: "Toplam", tone: "green" },
      { icon: CalendarCheck, label: "Tamamlanan konu", value: completedTopics, detail: `${subjects.length} ders içinde`, tone: "navy" },
    ],
  };
}

function buildWeeklySummary(state, recentTests) {
  const weeklyActivity = Array.isArray(state.weeklyActivity) ? state.weeklyActivity.map((value) => Number(value || 0)) : [];
  const weeklySolved = weeklyActivity.reduce((sum, value) => sum + value, 0);
  const recentSolved = recentTests.reduce((sum, test) => sum + Number(test.correct || 0) + Number(test.wrong || 0), 0);
  const solved = Number(state.weeklySolved || weeklySolved || recentSolved || 0);
  const correct = recentTests.reduce((sum, test) => sum + Number(test.correct || 0), 0);
  const wrong = recentTests.reduce((sum, test) => sum + Number(test.wrong || 0), 0);
  const total = correct + wrong;
  const overallSolved = Number(state.solvedQuestions || 0);
  const overallCorrect = Number(state.correctAnswers || 0);
  const accuracy = total
    ? Math.round((correct / total) * 100)
    : overallSolved
      ? Math.round((overallCorrect / overallSolved) * 100)
      : null;
  const minutes = Number(state.weeklyMinutes || state.studyMinutes || 0);
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  const activeDays = weeklyActivity.filter((value) => value > 0).length;
  const weeklyTarget = Math.max(1, Number(state.dailyGoal || 3) * 7);
  const rhythmValue = minutes ? `${hours} sa ${rest} dk` : `${activeDays}/7 gün`;
  const rhythmDetail = minutes ? "Gerçek çalışma süresi" : "Bu haftaki aktif gün";
  const rhythmPercent = minutes ? Math.min(100, Math.round((minutes / 600) * 100)) : Math.round((activeDays / 7) * 100);
  return [
    { label: "Çözülen soru", value: solved, detail: solved ? "Haftalık gerçek aktivite" : "Bu hafta test bekleniyor", percent: Math.min(100, Math.round((solved / weeklyTarget) * 100)) },
    { label: "Doğru oranı", value: accuracy === null ? "Veri yok" : `%${accuracy}`, detail: total ? "Son test ortalaması" : overallSolved ? "Toplam test ortalaması" : "Test sonrası hesaplanır", percent: accuracy ?? 0 },
    { label: minutes ? "Çalışma süresi" : "Aktif gün", value: rhythmValue, detail: rhythmDetail, percent: rhythmPercent },
  ];
}

function buildSubjectProgress(state) {
  const preferred = ["turkce", "matematik", "fen", "inkilap", "ingilizce"];
  if (Array.isArray(state.subjectProgress) && state.subjectProgress.length) {
    return state.subjectProgress.slice(0, 5).map((row, index) => ({
      id: row.subject || `subject-${index}`,
      name: row.subject || "LGS",
      short: (row.subject || "LGS").slice(0, 1).toLocaleUpperCase("tr"),
      progress: clampPercent(row.completion_percent),
      lastTopic: row.last_topic || "Yeni konu",
      topicId: row.last_topic_id || row.last_topic || "mixed",
      icon: iconForSubject(row.subject),
      accent: accentForSubject(row.subject).accent,
      soft: accentForSubject(row.subject).soft,
    }));
  }
  return preferred.map((id) => {
    const subject = dashboardSubjects.find((item) => item.id === id) || dashboardSubjects[0];
    const subjectTopics = topics.filter((topic) => topic.subjectId === subject.id);
    const realValues = subjectTopics.map((topic) => topicProgress(state, topic.id)).filter((value) => value > 0);
    const progress = realValues.length ? Math.round(realValues.reduce((sum, value) => sum + value, 0) / realValues.length) : clampPercent(subject.progress);
    const last = subjectTopics.find((topic) => topicProgress(state, topic.id) < 100) || subjectTopics[0];
    return {
      ...subject,
      short: subject.name.slice(0, 1).toLocaleUpperCase("tr"),
      progress,
      lastTopic: last?.name || subject.lastTopic || "Başlangıç",
      topicId: last?.id || subject.topicId || "mixed",
      icon: iconForSubject(subject.id),
      accent: accentForSubject(subject.id).accent,
      soft: accentForSubject(subject.id).soft,
    };
  });
}

function buildWeakTopics(state, focus) {
  if (Array.isArray(state.weakTopics) && state.weakTopics.length) {
    return state.weakTopics.map((row) => ({
      lesson: row.subject || "LGS",
      topic: row.topic || focus.topic.name,
      topicId: row.topic_id || focus.topic.id,
      success: clampPercent(row.success_percent, 79),
      wrong: Math.max(1, Number(row.wrong_count || 1)),
      reason: row.reason || "Son testte bu konuda başarı oranın %80 altında kaldı.",
    })).slice(0, 3);
  }
  const fromWrongs = (state.wrongs || []).slice(0, 6).reduce((items, wrong) => {
    const topicId = wrong.topicId || focus.topic.id;
    if (items.some((item) => item.topicId === topicId)) return items;
    items.push({
      lesson: wrong.lesson || "LGS",
      topic: wrong.topic || focus.topic.name,
      topicId,
      success: Math.min(79, Math.max(35, topicProgress(state, topicId) || 62)),
      wrong: Math.max(1, (state.wrongs || []).filter((item) => (item.topicId || focus.topic.id) === topicId).length),
    });
    return items;
  }, []);
  return (fromWrongs.length ? fromWrongs : dashboardWeakTopics).filter((item) => Number(item.success) < 80).slice(0, 3);
}

function buildRecentTests(state) {
  if (Array.isArray(state.testResults) && state.testResults.length) {
    return state.testResults.slice(-5).reverse().map((test) => ({
      title: test.topic || test.topicName || "Hızlı test",
      lesson: test.lesson || "LGS",
      correct: test.correct || 0,
      wrong: test.wrong || 0,
      percent: test.percent || 0,
      date: test.createdAt ? new Date(test.createdAt).toLocaleDateString("tr-TR", { day: "2-digit", month: "short" }) : "Son test",
    }));
  }
  return state.lastResult ? [{
    title: state.lastResult.topic || state.lastResult.topicName || "Son test",
    lesson: state.lastResult.lesson || "LGS",
    correct: state.lastResult.correct || 0,
    wrong: state.lastResult.wrong || 0,
    percent: state.lastResult.percent || 0,
    date: "Son test",
  }] : [];
}

function buildActivities(recentTests, plan, weakTopic) {
  const tests = recentTests.map((test) => ({
    title: test.title,
    detail: `${test.lesson} - ${test.correct} doğru, ${test.wrong} yanlış`,
    meta: `%${test.percent}`,
    kind: "score",
    icon: ClipboardCheck,
  }));
  return [
    { title: `${plan.topic} mini testi`, detail: `${plan.lesson} için ${plan.miniTest}`, meta: `${plan.minutes} dk`, kind: "time", icon: Timer },
    { title: `${plan.topic} video tekrarı`, detail: plan.video, meta: "Video", kind: "video", icon: Video },
    ...(weakTopic ? [{ title: "Derslit odak önerisi", detail: weakTopic.reason || `${weakTopic.topic} konusu öncelikli`, meta: "Öneri", kind: "ai", icon: Lightbulb }] : []),
    ...tests,
  ].slice(0, 5);
}

function buildContinueTarget(state, route, focus) {
  const lastResult = state.lastResult || {};
  if (lastResult.topicId) return { label: `${lastResult.topic || lastResult.topicName || "Son test"} tekrar testi`, path: `/app/quiz/${lastResult.topicId}?count=10&difficulty=all` };
  const lastVideo = state.lastVideo || state.lastWatchedVideo;
  if (lastVideo?.topicId) return { label: `${lastVideo.topic || "Son video"} sonrası mini test`, path: `/app/quiz/${lastVideo.topicId}?count=5&difficulty=all` };
  const topic = route.focusTopic || focus.topic;
  return { label: `${topic.name} konu tekrarı`, path: `/app/lesson/${topic.id}/mini-anlatim` };
}

function subjectFromTopic(topicId) {
  const topic = topics.find((item) => item.id === topicId);
  return topic ? subjectsById(topic.subjectId) : null;
}

function subjectsById(id) {
  return dashboardSubjects.find((subject) => subject.id === id);
}

function readableLessonName(value = "LGS") {
  if (typeof value !== "string") return "LGS";
  const map = {
    turkce: "Türkçe",
    matematik: "Matematik",
    fen: "Fen Bilimleri",
    inkilap: "İnkılap Tarihi",
    ingilizce: "İngilizce",
    din: "Din Kültürü",
  };
  return map[value] || value;
}

function iconForSubject(value = "") {
  const key = String(value).toLocaleLowerCase("tr");
  if (key.includes("mat")) return Calculator;
  if (key.includes("fen")) return FlaskConical;
  if (key.includes("ink") || key.includes("tarih")) return Landmark;
  if (key.includes("ing")) return Languages;
  return BookOpen;
}

function accentForSubject(value = "") {
  const key = String(value).toLocaleLowerCase("tr");
  if (key.includes("mat")) return { accent: "#6d5dfc", soft: "rgba(109, 93, 252, 0.13)" };
  if (key.includes("fen")) return { accent: "#00a7a7", soft: "rgba(0, 167, 167, 0.12)" };
  if (key.includes("ink") || key.includes("tarih")) return { accent: "#ef7b45", soft: "rgba(239, 123, 69, 0.13)" };
  if (key.includes("ing")) return { accent: "#2f7df6", soft: "rgba(47, 125, 246, 0.13)" };
  return { accent: "#2563eb", soft: "rgba(37, 99, 235, 0.13)" };
}

function clampPercent(value, max = 100) {
  return Math.max(0, Math.min(max, Math.round(Number(value || 0))));
}

function leagueNameForXp(xp = 0) {
  const value = Number(xp) || 0;
  if (value >= 2400) return "Elmas Lig";
  if (value >= 1200) return "Altın Lig";
  if (value >= 500) return "Gümüş Lig";
  return "Bronz Lig";
}
