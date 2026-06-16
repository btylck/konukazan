import { BarChart3, BookOpen, Brain, CalendarCheck, Check, Flame, Play, Target, Trophy, Video } from "lucide-react";
import { memo, useCallback, useMemo } from "react";
import { useNavigate, useOutletContext } from "react-router-dom";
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
  const displayName = studentDisplayName(game.state, "Öğrenci");

  const openRoute = useCallback(() => navigate(todayPlan.path), [navigate, todayPlan.path]);
  const openVideo = useCallback(() => navigate("/app/videos"), [navigate]);
  const openMiniTest = useCallback(() => navigate(`/app/quiz/${todayPlan.topicId}?count=10&difficulty=all`), [navigate, todayPlan.topicId]);
  const openDerslit = useCallback(() => navigate("/app/coach"), [navigate]);
  const openSubject = useCallback((subject) => navigate(`/app/topic/${subject.topicId}`), [navigate]);
  const openActivities = useCallback(() => navigate("/app/results"), [navigate]);

  return (
    <section className="kk-workdesk kk-dashboard kk-dashboard-editorial kk-student-home">
      <div className="kk-workdesk-grid">
        <MemoHero name={displayName} stats={stats} />
        <MemoTodayRouteCard plan={todayPlan} onStart={openRoute} onVideo={openVideo} onMiniTest={openMiniTest} />
        <MemoStatusPanel stats={stats} />
        <MemoDerslitPanel weakTopic={weakTopic} plan={todayPlan} onApply={openDerslit} />
        <MemoSubjectsPanel subjects={subjects} onOpen={openSubject} />
        <MemoActivitiesPanel activities={activities} onOpenAll={openActivities} />
      </div>
    </section>
  );
}

function Hero({ name, stats }) {
  return (
    <header className="kk-workdesk-hero">
      <div>
        <p className="kk-workdesk-kicker">KonuKazan öğrenci çalışma masası</p>
        <h1>Merhaba, {name}</h1>
        <p>Bugünkü çalışma rotan hazır.</p>
      </div>
      <div className="kk-workdesk-hero-stats" aria-label="Özet durum">
        <MiniStat label="XP" value={stats.xp} />
        <MiniStat label="Seri" value={`${stats.streak} gün`} />
        <MiniStat label="Seviye" value={stats.level} />
      </div>
    </header>
  );
}

function TodayRouteCard({ plan, onStart, onVideo, onMiniTest }) {
  return (
    <section className="kk-workdesk-route-card" aria-labelledby="today-route-title">
      <div className="kk-workdesk-route-head">
        <div>
          <p className="kk-workdesk-kicker">Bugünün rotası</p>
          <h2 id="today-route-title">{plan.lesson} çalışması</h2>
          <p>{plan.reason}</p>
        </div>
        <span>{plan.minutes} dk</span>
      </div>
      <div className="kk-route-focus-grid">
        <InfoTile icon={BookOpen} label="Önerilen ders" value={plan.lesson} />
        <InfoTile icon={Target} label="Önerilen konu" value={plan.topic} />
        <InfoTile icon={Check} label="Mini test" value={plan.miniTest} />
        <InfoTile icon={Video} label="Video önerisi" value={plan.video} />
      </div>
      <div className="kk-workdesk-actions">
        <button type="button" className="kk-workdesk-primary" onClick={onStart}>
          <Play size={18} fill="currentColor" />
          Çalışmaya Başla
        </button>
        <button type="button" className="kk-workdesk-secondary" onClick={onMiniTest}>Mini Test</button>
        <button type="button" className="kk-workdesk-secondary" onClick={onVideo}>Video</button>
      </div>
    </section>
  );
}

function StatusPanel({ stats }) {
  return (
    <aside className="kk-workdesk-status" aria-label="Kompakt durum kartları">
      {stats.cards.map((item) => (
        <StatusCard key={item.label} {...item} />
      ))}
    </aside>
  );
}

function DerslitPanel({ weakTopic, plan, onApply }) {
  const topic = weakTopic?.topic || plan.topic;
  const reason = weakTopic
    ? `Son çalışmalarda ${topic} konusundaki başarı oranın %${weakTopic.success}.`
    : `${topic} bugünkü rotada en verimli başlangıç noktası.`;
  return (
    <section className="kk-workdesk-derslit">
      <div className="kk-workdesk-panel-title">
        <Brain size={20} />
        <div>
          <p className="kk-workdesk-kicker">Derslit Öneriyor</p>
          <h2>{topic}</h2>
        </div>
      </div>
      <div className="kk-derslit-copy">
        <p><strong>Zayıf konu</strong><span>{topic}</span></p>
        <p><strong>Neden önerildi?</strong><span>{reason}</span></p>
        <p><strong>Sonraki adım</strong><span>{plan.miniTest} ve kısa konu tekrarı.</span></p>
      </div>
      <button type="button" className="kk-workdesk-primary" onClick={onApply}>Öneriyi Uygula</button>
    </section>
  );
}

function SubjectsPanel({ subjects, onOpen }) {
  return (
    <section className="kk-workdesk-subjects">
      <div className="kk-workdesk-section-head">
        <div>
          <p className="kk-workdesk-kicker">Dersler</p>
          <h2>Kaldığın yerden devam et</h2>
        </div>
      </div>
      <div className="kk-subject-desk-grid">
        {subjects.map((subject) => (
          <button key={subject.id} type="button" className="kk-subject-desk-card" onClick={() => onOpen(subject)}>
            <div>
              <span>{subject.short}</span>
              <strong>{subject.name}</strong>
            </div>
            <p>{subject.lastTopic}</p>
            <div className="kk-subject-progress" aria-label={`${subject.name} ilerleme yüzde ${subject.progress}`}>
              <span style={{ width: `${subject.progress}%` }} />
            </div>
            <footer>
              <span>%{subject.progress}</span>
              <span>Devam Et</span>
            </footer>
          </button>
        ))}
      </div>
    </section>
  );
}

function ActivitiesPanel({ activities, onOpenAll }) {
  return (
    <section className="kk-workdesk-activities">
      <div className="kk-workdesk-section-head">
        <div>
          <p className="kk-workdesk-kicker">Son aktiviteler</p>
          <h2>Bugünkü görev akışı</h2>
        </div>
        <button type="button" className="kk-workdesk-link" onClick={onOpenAll}>Tümünü gör</button>
      </div>
      <div className="kk-activity-list">
        {activities.slice(0, 5).map((item, index) => (
          <article key={`${item.title}-${index}`} className="kk-activity-row">
            <span>{index + 1}</span>
            <div>
              <strong>{item.title}</strong>
              <p>{item.detail}</p>
            </div>
            <small>{item.meta}</small>
          </article>
        ))}
      </div>
    </section>
  );
}

function MiniStat({ label, value }) {
  return (
    <div className="kk-mini-stat">
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}

function StatusCard({ icon: Icon, label, value, detail }) {
  return (
    <article className="kk-status-card">
      <Icon size={18} />
      <div>
        <span>{label}</span>
        <strong>{value}</strong>
        <small>{detail}</small>
      </div>
    </article>
  );
}

function InfoTile({ icon: Icon, label, value }) {
  return (
    <article className="kk-info-tile">
      <Icon size={18} />
      <div>
        <span>{label}</span>
        <strong>{value}</strong>
      </div>
    </article>
  );
}

const MemoHero = memo(Hero);
const MemoTodayRouteCard = memo(TodayRouteCard);
const MemoStatusPanel = memo(StatusPanel);
const MemoDerslitPanel = memo(DerslitPanel);
const MemoSubjectsPanel = memo(SubjectsPanel);
const MemoActivitiesPanel = memo(ActivitiesPanel);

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
  };
}

function buildDashboardStats(state, subjects) {
  const dailyGoal = Math.max(1, Number(state.dailyGoal || 40));
  const solvedToday = Math.min(dailyGoal, Math.max(Number(state.solvedToday || 0), Number(state.dailyCompleted || 0) * 8));
  const completedTopics = subjects.filter((subject) => subject.progress >= 100).length;
  const xp = Number(state.xp || 0);
  return {
    xp,
    streak: Number(state.streak || 0),
    level: leagueNameForXp(xp),
    cards: [
      { icon: Target, label: "Günlük hedef", value: `${solvedToday}/${dailyGoal}`, detail: `%${Math.round((solvedToday / dailyGoal) * 100)} tamamlandı` },
      { icon: Trophy, label: "XP", value: xp, detail: leagueNameForXp(xp) },
      { icon: Flame, label: "Seri", value: `${Number(state.streak || 0)} gün`, detail: "Düzenli çalışma" },
      { icon: BarChart3, label: "Çözülen soru", value: Number(state.solvedQuestions || 0), detail: "Toplam" },
      { icon: CalendarCheck, label: "Tamamlanan konu", value: completedTopics, detail: `${subjects.length} ders içinde` },
    ],
  };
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
  }));
  return [
    { title: `${plan.topic} mini testi`, detail: `${plan.lesson} için ${plan.miniTest}`, meta: `${plan.minutes} dk` },
    { title: `${plan.topic} video tekrarı`, detail: plan.video, meta: "Video" },
    ...(weakTopic ? [{ title: "Derslit odak önerisi", detail: weakTopic.reason || `${weakTopic.topic} konusu öncelikli`, meta: "Öneri" }] : []),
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
