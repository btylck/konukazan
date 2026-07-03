import {
  ArrowRight,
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
  Play,
  Sparkles,
  Target,
  Timer,
  Trophy,
  Video,
} from "lucide-react";
import { memo, useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate, useOutletContext } from "react-router-dom";
import { dashboardSubjects, dashboardWeakTopics } from "../../data/dashboardMock";
import { topics } from "../../data/topics";
import { buildDailyLearningRoute, getAdaptiveFocus } from "../../engine/learningEngine";
import { FEATURES, canUseFeature } from "../../lib/plans";
import { studentDisplayName } from "../../utils/displayName";
import { topicProgress } from "../../utils/progress";
import { PlanStatusCard } from "../../components/plus/PlanComponents";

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
  const openExam = useCallback(() => navigate("/app/exams"), [navigate]);
  const canUseDerslit = canUseFeature(game.state, FEATURES.AI_COACH);
  const openDerslit = useCallback(() => navigate(canUseDerslit ? "/app/coach" : "/app/plus?feature=ai_coach"), [navigate, canUseDerslit]);
  const openSubject = useCallback((subject) => navigate(`/app/topic/${subject.topicId}`), [navigate]);
  const openActivities = useCallback(() => navigate("/app/results"), [navigate]);

  return (
    <section className="kk-study-desk">
      <div className="kk-study-desk-shell">
        <MemoHero name={displayName} stats={stats} plan={todayPlan} weakTopic={weakTopic} />
        <main className="kk-study-desk-primary" aria-label="Bugünkü çalışma kontrol merkezi">
          <div className="kk-study-command-stack">
            <MemoTodayRouteCard plan={todayPlan} onStart={openRoute} onVideo={openVideo} onMiniTest={openMiniTest} onNotes={openNotes} />
            <MemoExamBridgeCard plan={todayPlan} onOpen={openExam} />
          </div>
          <aside className="kk-study-insight-stack" aria-label="Öneriler ve üyelik">
            <MemoDerslitPanel weakTopic={weakTopic} plan={todayPlan} onApply={openDerslit} />
            <div className="kk-study-plus-slot">
              <PlanStatusCard game={game} />
            </div>
          </aside>
        </main>
        <section className="kk-study-desk-secondary">
          <MemoSubjectsPanel subjects={subjects} onOpen={openSubject} />
          <MemoActivitiesPanel activities={activities} onOpenAll={openActivities} />
        </section>
        <MemoWeeklyPanel weekly={weekly} />
      </div>
    </section>
  );
}

function Hero({ name, stats, plan, weakTopic }) {
  return (
    <header className="kk-study-hero">
      <div className="kk-study-hero-copy">
        <h1>Merhaba {name}</h1>
        <p>Bugünkü çalışma rotan hazır. {plan.topic} ile başla, 10 soruluk mini testle pekiştir ve eksiklerini Derslit ile kapat.</p>
        <div className="kk-study-hero-actions" aria-label="Bugünkü öncelik">
          <span><Target size={15} /> Ana görev: {plan.lesson}</span>
          <span><Lightbulb size={15} /> Zayıf konu: {weakTopic?.topic || plan.topic}</span>
        </div>
      </div>
      <div className="kk-study-status-strip" aria-label="Özet durum">
        {stats.cards.slice(0, 4).map((item, index) => (
          <StudyStat key={item.label} icon={item.icon} tone={item.tone} label={item.label} value={item.value} detail={item.detail} index={index} />
        ))}
      </div>
    </header>
  );
}

function TodayRouteCard({ plan, onStart, onVideo, onMiniTest, onNotes }) {
  return (
    <section className="kk-study-route-card" aria-labelledby="today-route-title">
      <div className="kk-study-route-main">
        <div className="kk-study-route-copy">
          <p className="kk-study-kicker">Bugünün Rotası</p>
          <h2 id="today-route-title">{plan.lesson} çalışması</h2>
          <p>{plan.reason}</p>
        </div>
        <dl className="kk-study-route-facts">
          <div>
            <dt>Önerilen ders</dt>
            <dd>{plan.lesson}</dd>
          </div>
          <div>
            <dt>Önerilen konu</dt>
            <dd>{plan.topic}</dd>
          </div>
          <div>
            <dt>Tahmini süre</dt>
            <dd>{plan.minutes} dk</dd>
          </div>
          <div>
            <dt>Mini test</dt>
            <dd>10 soru</dd>
          </div>
        </dl>
        <div className="kk-study-actions">
          <button type="button" className="kk-study-primary" onClick={onStart}>
            <Play size={18} fill="currentColor" />
            Çalışmaya Başla
          </button>
          <button type="button" className="kk-study-secondary" onClick={onMiniTest}>Mini Test</button>
          <button type="button" className="kk-study-secondary" onClick={onVideo}>Video</button>
          <button type="button" className="kk-study-secondary" onClick={onNotes}>Konu Notu</button>
        </div>
      </div>
      <div className="kk-study-route-plan">
        <div className="kk-study-route-plan-head">
          <p className="kk-study-kicker">Rota adımları</p>
          <span>{plan.minutes} dk</span>
        </div>
        <ol>
          {plan.steps.map((step, index) => (
            <li key={step.title} style={{ "--stagger": index }}>
              <span>{index + 1}</span>
              <div>
                <strong>{step.title}</strong>
                <p>{step.detail}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

function ExamBridgeCard({ plan, onOpen }) {
  return (
    <section className="kk-study-exam-bridge" aria-labelledby="dashboard-exam-title">
      <div className="kk-study-exam-copy">
        <p className="kk-study-kicker">Sıradaki Büyük Adım</p>
        <h2 id="dashboard-exam-title">LGS denemesi hazır</h2>
        <p>{plan.lesson} rotanı tamamladıktan sonra seviyeni gerçek sınav düzeninde ölç.</p>
      </div>
      <div className="kk-study-exam-metrics" aria-label="Deneme sınavı bilgileri">
        <span data-kind="question"><ClipboardCheck size={15} /> 50 soru</span>
        <span data-kind="time"><Timer size={15} /> 90 dk</span>
        <span data-kind="score"><Trophy size={15} /> Net analizi</span>
      </div>
      <button type="button" className="kk-study-exam-action" onClick={onOpen}>
        Bu sınava git <ArrowRight size={16} />
      </button>
    </section>
  );
}

function DerslitPanel({ weakTopic, plan, onApply }) {
  const topic = weakTopic?.topic || plan.topic;
  const reason = weakTopic
    ? `Son çalışmalarda ${topic} konusundaki başarı oranın %${weakTopic.success}.`
    : `${topic} bugünkü rotada en verimli başlangıç noktası.`;
  return (
    <section className="kk-study-derslit">
      <div className="kk-study-panel-title">
        <span><Bot size={20} /></span>
        <div>
          <p className="kk-study-kicker">Derslit Öneriyor</p>
          <h2>{topic}</h2>
        </div>
      </div>
      <p className="kk-study-derslit-lead">Önce bu eksik halkayı kapat. Sonraki testte net artışı için en kısa yol burada.</p>
      <div className="kk-study-advice">
        <div>
          <span>Zayıf konu</span>
          <strong>{topic}</strong>
        </div>
        <div>
          <span>Neden önerildi?</span>
          <p>{reason}</p>
        </div>
        <div>
          <span>Sonraki adım</span>
          <p>{plan.miniTest} çöz.</p>
        </div>
      </div>
      <button type="button" className="kk-study-primary" onClick={onApply}>Öneriyi Uygula <ArrowRight size={16} /></button>
    </section>
  );
}

function SubjectsPanel({ subjects, onOpen }) {
  return (
    <section className="kk-study-subjects">
      <div className="kk-study-section-head">
        <div>
          <p className="kk-study-kicker">Derslerdeki Durumun</p>
          <h2>Kaldığın yerler</h2>
        </div>
        <span className="kk-study-section-note">En verimli devam noktaları</span>
      </div>
      <div className="kk-study-subject-grid">
        {subjects.map((subject, index) => (
          <button
            key={subject.id}
            type="button"
            className="kk-study-subject-card"
            style={{ "--subject-accent": subject.accent, "--subject-soft": subject.soft, "--progress": `${subject.progress}%`, "--stagger": index }}
            onClick={() => onOpen(subject)}
          >
            <span className="kk-study-subject-icon">{subject.icon ? <subject.icon size={17} /> : subject.short}</span>
            <strong>{subject.name}</strong>
            <p>{subject.lastTopic}</p>
            <div className="kk-study-progress" aria-label={`${subject.name} ilerleme yüzde ${subject.progress}`}>
              <span />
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
    <section className="kk-study-activities">
      <div className="kk-study-section-head">
        <div>
          <p className="kk-study-kicker">Son Aktiviteler</p>
          <h2>Bugünün kısa özeti</h2>
        </div>
        <button type="button" className="kk-study-link" onClick={onOpenAll}>Tümünü Gör <ArrowRight size={15} /></button>
      </div>
      <div className="kk-study-activity-list">
        {activities.slice(0, 4).map((item, index) => (
          <article key={`${item.title}-${index}`} className="kk-study-activity-row" data-kind={item.kind} style={{ "--stagger": index }}>
            <span>{item.icon ? <item.icon size={17} /> : index + 1}</span>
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

function WeeklyPanel({ weekly }) {
  return (
    <section className="kk-study-weekly">
      <div className="kk-study-section-head">
        <div>
          <p className="kk-study-kicker">Haftalık İlerleme</p>
          <h2>Çalışma ritmin</h2>
        </div>
        <span className="kk-study-section-note">Bu haftaki ivme</span>
      </div>
      <div className="kk-study-weekly-grid">
        {weekly.map((item, index) => (
          <article key={item.label} style={{ "--progress": `${item.percent}%`, "--stagger": index }}>
            <span>{item.label}</span>
            <strong><CountUpValue value={item.value} /></strong>
            <small>{item.detail}</small>
            <i aria-hidden="true"><b /></i>
          </article>
        ))}
      </div>
    </section>
  );
}

function StudyStat({ icon: Icon, tone = "blue", label, value, detail, index = 0 }) {
  return (
    <article data-tone={tone} style={{ "--stagger": index }}>
      <div className="kk-study-stat-icon">{Icon ? <Icon size={15} /> : <Sparkles size={15} />}</div>
      <div>
        <span>{label}</span>
        <strong>{value}</strong>
        <small>{detail}</small>
      </div>
    </article>
  );
}

function CountUpValue({ value }) {
  const isNumber = typeof value === "number";
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    if (!isNumber) return undefined;
    let frame = 0;
    const totalFrames = 32;
    const interval = window.setInterval(() => {
      frame += 1;
      const progress = 1 - Math.pow(1 - frame / totalFrames, 3);
      setDisplay(Math.round(value * progress));
      if (frame >= totalFrames) window.clearInterval(interval);
    }, 24);
    return () => window.clearInterval(interval);
  }, [isNumber, value]);

  return isNumber ? display : value;
}

const MemoHero = memo(Hero);
const MemoTodayRouteCard = memo(TodayRouteCard);
const MemoExamBridgeCard = memo(ExamBridgeCard);
const MemoDerslitPanel = memo(DerslitPanel);
const MemoSubjectsPanel = memo(SubjectsPanel);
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
  const dailyGoal = 3;
  const solvedToday = Math.min(dailyGoal, Math.max(Number(state.dailyCompleted || 0), Math.floor(Number(state.solvedToday || 0) / 10)));
  const completedTopics = subjects.filter((subject) => subject.progress >= 100).length;
  const xp = Number(state.xp || 0);
  return {
    xp,
    streak: Number(state.streak || 0),
    level: leagueNameForXp(xp),
    cards: [
      { icon: Target, label: "Günlük hedef", value: `${solvedToday}/${dailyGoal}`, detail: `${dailyGoal - solvedToday > 0 ? dailyGoal - solvedToday : 0} adım kaldı`, tone: "blue" },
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
  if (key.includes("ing")) return { accent: "#4f46e5", soft: "rgba(79, 70, 229, 0.13)" };
  return { accent: "#4f46e5", soft: "rgba(79, 70, 229, 0.13)" };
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
