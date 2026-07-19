import { memo, useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useOutletContext, useParams, useSearchParams } from "react-router-dom";
import {
  Activity,
  AlertTriangle,
  Award,
  BarChart3,
  BookOpen,
  Bot,
  Brain,
  Calculator,
  Check,
  CheckSquare,
  ChevronLeft,
  ClipboardList,
  Clock,
  Code,
  Download,
  FileCheck2,
  FileText,
  Filter,
  FolderOpen,
  Flag,
  Flame,
  Gift,
  Heart,
  Lightbulb,
  Lock,
  LogOut,
  Mail,
  Medal,
  MessageCircle,
  GripVertical,
  Bold,
  Heading1,
  Heading2,
  Italic,
  Link as LinkIcon,
  List,
  ListOrdered,
  LayoutGrid,
  NotebookPen,
  Plus,
  Play,
  Printer,
  Quote,
  Rows3,
  RotateCcw,
  Save as SaveIcon,
  Search,
  Send,
  ShieldCheck,
  Settings,
  Sparkles,
  Star,
  Target,
  Tag,
  Trash2,
  Trophy,
  Underline,
  UserRound,
  Users,
  Wand2,
  X,
  Zap,
} from "lucide-react";
import { subjects } from "../data/subjects";
import { topics, getTopic } from "../data/topics";
import { lessons, topicTasks } from "../data/lessons";
import { topicContents } from "../data/topicContents";
import { courseReviewHierarchy, courseReviewStats, getCourseReviewTopicContent } from "../data/courseReviews";
import { allQuestions, selectQuestions } from "../data/questions";
import { lgsPreferenceSchools } from "../data/lgsPreferenceSchools";
import { turkeyLocations } from "../data/turkeyLocations";
import { buildWeeklyExamQuestions, getActiveWeeklyExam, getPastWeeklyExams, lgsExamLessons, lgsScoreSettings, lgsSessions } from "../data/exams";
import { buildFeedbackPayload, feedbackTypes, sendFeedback } from "../lib/feedback";
import { clearAuthSession } from "../lib/supabaseAuth";
import { fetchAdminOverview, fetchLeagueState, fetchOfficialExamDefinition, fetchOfficialExamLeaderboard, fetchOfficialExamResult, fetchPublicProfile, finalizeOfficialExamRankings, recordWatchedVideo, startOfficialExamAttempt, submitOfficialExamAttempt, updateProfileFields } from "../lib/supabaseDb";
import { badges } from "../data/badges";
import { shopItems } from "../data/shop";
import { contentPipeline, contentStatuses, institutionSummary, mockAssignments, mockClasses, mockStudents, platformRoles, trialHistory, trustCards } from "../data/platform";
import { GhostButton, PrimaryButton } from "../components/ui/Buttons";
import { CoinCounter, HeartCounter } from "../components/ui/Counters";
import { Modal } from "../components/ui/Modal";
import { DefaultProfileIcon, ProfilePhoto } from "../components/ui/ProfilePhoto";
import { LockedFeature, PlanStatusCard, PremiumBadge } from "../components/plus/PlanComponents";
import { brandConfig } from "../config/brand";
import {
  analyzeDerslitMessage,
  buildDerslitBackendPayload,
  datasetFallbackMessage,
  formatDerslitCounter,
  getDerslitInputStats,
  getDerslitSuggestions,
  requestDerslitBackendAnswer,
  validateDerslitInput,
} from "../config/derslit";
import { KonuKazanDashboard } from "./dashboard/KonuKazanDashboard";
import { isTopicUnlocked, previousTopicName, topicProgress } from "../utils/progress";
import { usePlan } from "../hooks/usePlan";
import { FEATURES, PLUS_BADGES, PLUS_COIN_COST } from "../lib/plans";
import { normalizeUsername, usernameErrorFromBackend, validateSafeName, validateUsername } from "../utils/profileValidation";
import { studentDisplayName } from "../utils/displayName";
import {
  analyzeUserWeakness,
  buildCoachContext,
  buildDailyLearningRoute,
  buildWrongReviewPlan,
  calculateReadinessScore,
  getAdaptiveFocus as engineAdaptiveFocus,
  selectNextBestQuestions,
} from "../engine/learningEngine";
import { buildExamLeaderboard, calculateExamResult, calculateLgsPlacementScore } from "../engine/examEngine";

function useGame() {
  return useOutletContext();
}

function lessonNameForTopic(topicId, fallbackLesson) {
  const topic = topics.find((item) => item.id === topicId);
  const subject = topic ? subjects.find((item) => item.id === topic.subjectId) : null;
  return subject?.name || fallbackLesson;
}

function formatTimer(totalSeconds) {
  const safeSeconds = Math.max(0, Number(totalSeconds) || 0);
  const minutes = Math.floor(safeSeconds / 60);
  const seconds = safeSeconds % 60;
  return `${minutes}:${String(seconds).padStart(2, "0")}`;
}

function subjectOf(topic) {
  return subjects.find((subject) => subject.id === topic.subjectId) || subjects[0];
}

function readableTurkishText(value = "") {
  const text = String(value || "");
  if (!/[ÃÄÅ]/.test(text)) return text;
  try {
    return decodeURIComponent(escape(text));
  } catch {
    return text;
  }
}

function dailyQuestsFor(game) {
  const focus = getAdaptiveFocus(game);
  const focusSubject = subjectOf(focus.topic);
  const sameSubjectTopics = topics.filter((topic) => topic.subjectId === focus.topic.subjectId && topic.id !== focus.topic.id);
  const practiceTopic = sameSubjectTopics.find((topic) => topicProgress(game.state, topic.id) < 80) || focus.topic;
  const reviewTopic = sameSubjectTopics.find((topic) => topic.id !== practiceTopic.id && topicProgress(game.state, topic.id) < 80) || focus.topic;
  return [
    { id: "adaptive-focus", title: `${focus.topic.name} güçlendirme`, topicId: focus.topic.id, icon: BookOpen, xp: 25, coins: 8, minutes: 5, difficulty: focus.difficulty, progress: focus.mastery },
    { id: "focus-practice", title: `${focusSubject.name}: ${practiceTopic.name}`, topicId: practiceTopic.id, icon: Target, xp: 30, coins: 10, minutes: 7, difficulty: focus.difficulty, progress: topicProgress(game.state, practiceTopic.id) },
    { id: "focus-review", title: `Tekrar: ${reviewTopic.name}`, topicId: reviewTopic.id, icon: Zap, xp: 15, coins: 6, minutes: 3, difficulty: "Kolay", progress: topicProgress(game.state, reviewTopic.id) },
    { id: "bonus-yanlis-duzelt", title: "Bonus: Yanlışlarını düzelt", topicId: focus.topic.id, icon: BarChart3, xp: 40, coins: 15, minutes: 6, difficulty: "Bonus", progress: game.state.wrongs.length ? 10 : 100 },
  ];
}

function getAdaptiveFocus(game) {
  return engineAdaptiveFocus(game.state);
}

function normalizeVideoMeta(video) {
  const youtubeId = video.youtubeId ||
    video.id ||
    (String(video.youtubeUrl || "").match(/[?&]v=([^&]+)/)?.[1]) ||
    (String(video.embedUrl || "").match(/embed\/([^?]+)/)?.[1]) ||
    "";
  const clean = (value = "") => String(value)
    .toLocaleLowerCase("tr-TR")
    .replaceAll("ı", "i")
    .replaceAll("ğ", "g")
    .replaceAll("ü", "u")
    .replaceAll("ş", "s")
    .replaceAll("ö", "o")
    .replaceAll("ç", "c")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
  const readableVideo = {
    ...video,
    title: readableTurkishText(video.title),
    channel: readableTurkishText(video.channel),
    subject: readableTurkishText(video.subject),
    topic: readableTurkishText(video.topic),
    type: readableTurkishText(video.type),
    difficulty: readableTurkishText(video.difficulty),
    description: readableTurkishText(video.description),
  };
  const declaredSubject = subjects.find((subject) => clean(readableTurkishText(subject.name)) === clean(readableVideo.subject) || clean(readableTurkishText(subject.short)) === clean(readableVideo.subject));
  const topicFromId = topics.find((item) => item.id === readableVideo.topicId);
  const idMatchesDeclaredSubject = topicFromId && (!declaredSubject || topicFromId.subjectId === declaredSubject.id);
  const titleText = clean([readableVideo.title, readableVideo.topic].join(" "));
  const topicFromTitle = topics
    .filter((item) => !declaredSubject || item.subjectId === declaredSubject.id)
    .find((item) => clean(readableTurkishText(item.name)).split(" ").filter((part) => part.length > 2).every((part) => titleText.includes(part)));
  const topic = topicFromTitle || (idMatchesDeclaredSubject ? topicFromId : null);
  const subject = topic ? subjectOf(topic) : declaredSubject;
  const topicName = readableTurkishText(topic?.name || readableVideo.topic);
  const subjectName = readableTurkishText(subject?.name || readableVideo.subject);
  const tags = Array.from(new Set([subjectName, topicName, readableVideo.type, readableVideo.difficulty, "LGS"].filter(Boolean)));
  return {
    ...readableVideo,
    id: youtubeId || readableVideo.id,
    youtubeId,
    channelName: readableVideo.channel,
    grade: 8,
    topicId: topic?.id || readableVideo.topicId,
    subject: subjectName,
    topic: topicName,
    unit: readableTurkishText(video.unit || topicName),
    sourceUrl: readableVideo.youtubeUrl || (youtubeId ? `https://www.youtube.com/watch?v=${youtubeId}` : ""),
    relatedTestId: readableVideo.relatedTestId || topic?.id || readableVideo.topicId,
    watchedProgress: Number(readableVideo.watchedProgress || 0),
    thumbnailUrl: readableVideo.thumbnailUrl || (youtubeId ? `https://img.youtube.com/vi/${youtubeId}/hqdefault.jpg` : ""),
    embedUrl: readableVideo.embedUrl || (youtubeId ? `https://www.youtube.com/embed/${youtubeId}` : ""),
    tags,
    description: readableVideo.description?.includes("LGS Tekrar")
      ? `${readableVideo.channel} kanalından ${topicName} için seçilmiş gerçek YouTube ders videosu.`
      : readableVideo.description,
  };
}

function examWeakTopics(result) {
  return Object.entries(result.topicScores || {})
    .map(([topic, score]) => {
      const wrongCount = Math.max(0, score.total - score.correct);
      return {
        topic: score.topic || topic,
        topicId: score.topicId,
        lesson: score.lesson,
        grade: score.grade,
        correct: score.correct,
        total: score.total,
        wrong: wrongCount,
        rate: score.total ? score.correct / score.total : 0,
      };
    })
    .sort((a, b) => b.wrong - a.wrong || a.rate - b.rate)
    .slice(0, 3);
}

function quizWeakTopics(result) {
  return (result.topicResults || [])
    .map((score) => {
      const wrong = Math.max(0, (score.total || 0) - (score.correct || 0));
      const percent = score.total ? Math.round((score.correct / score.total) * 100) : 0;
      return {
        ...score,
        wrong,
        percent,
        priority: wrong >= 2 || percent < 60 ? "Yüksek" : wrong ? "Orta" : "Düşük",
        recommendation: wrong
          ? `${score.topic} konusunda ${wrong} hata var. Önce kısa anlatım, sonra 5 benzer soru çöz.`
          : `${score.topic} iyi gidiyor. Bu konuyu korumak için yarın 3 soru yeterli.`,
      };
    })
    .sort((a, b) => b.wrong - a.wrong || a.percent - b.percent)
    .slice(0, 3);
}

function PageTitle({ title, subtitle, action }) {
  return (
    <div className="mb-6 flex flex-col justify-between gap-4 md:flex-row md:items-end">
      <div>
        <h1 className="text-4xl font-black tracking-normal text-slate-900 md:text-5xl">{title}</h1>
        <p className="mt-2 max-w-2xl font-semibold text-slate-500">{subtitle}</p>
      </div>
      {action}
    </div>
  );
}

export function Dashboard() {
  return <KonuKazanDashboard />;
}

export function WeeklyCalendar() {
  const days = ["Pzt", "Sal", "Çar", "Per", "Cum", "Cmt", "Paz"];
  return (
    <div className="level-map-panel rounded-[2rem] p-5">
      <h2 className="text-2xl font-black">Haftalık seri</h2>
      <div className="mt-4 grid grid-cols-7 gap-2">
        {days.map((day, index) => (
          <div key={day} className={`grid min-h-20 place-items-center rounded-2xl font-black ${index < 4 ? "bg-green-100 text-green-700" : index === 4 ? "bg-indigo-600 text-white shadow-lg shadow-indigo-500/20 pulse-glow" : "bg-slate-100 text-slate-400"}`}>
            <span>{day}</span>
            {index < 5 ? <Check size={18} /> : <Flame size={16} />}
          </div>
        ))}
      </div>
    </div>
  );
}

export function LessonPathPage() {
  const game = useGame();
  const navigate = useNavigate();
  const [filter, setFilter] = useState("all");
  const [locked, setLocked] = useState(null);
  const visibleSubjects = filter === "all" ? subjects : subjects.filter((subject) => subject.id === filter);
  const focusedSubject = getFocusedSubject(game.state, filter);
  const focusedStats = getSubjectIslandStats(game.state, focusedSubject);
  const pathOverview = getLearningPathOverview(game.state);

  function openTopic(topic) {
    if (!isTopicUnlocked(game.state, topic)) {
      setLocked(topic);
      return;
    }
    navigate("/app/topic/" + topic.id);
  }

  return (
    <section className="page-enter learning-path-page mx-auto max-w-[1240px] pb-8">
      <LearningPathHeader focusedSubject={focusedSubject} focusedStats={focusedStats} overview={pathOverview} filter={filter} onFilter={setFilter} />
      <LearningPathLayout side={<LearningSidebarPanel subject={focusedSubject} stats={focusedStats} overview={pathOverview} onTopic={() => focusedStats.nextTopic && openTopic(focusedStats.nextTopic)} />}>
        {visibleSubjects.map((subject, index) => (
          <div key={subject.id}>
            <SubjectIslandCard subject={subject} state={game.state} onTopic={openTopic} />
            {index < visibleSubjects.length - 1 ? <IslandTransitionCard subject={subject} nextSubject={visibleSubjects[index + 1]} /> : null}
          </div>
        ))}
      </LearningPathLayout>
      <CourseReviewDirectory subjects={visibleSubjects} onTopic={openTopic} />
      {locked ? (
        <Modal title="Konu kilitli" onCancel={() => setLocked(null)} confirmText="Tamam">
          Bu konuyu açmak için önce <b>{previousTopicName(locked, topics)}</b> görevini tamamla.
        </Modal>
      ) : null}
    </section>
  );
}

function CourseReviewDirectory({ subjects: visibleSubjects, onTopic }) {
  const visibleSubjectIds = new Set(visibleSubjects.map((subject) => subject.id));
  const lessonsToShow = courseReviewHierarchy.filter((lesson) => visibleSubjectIds.has(lesson.subjectId));

  return (
    <section className="mt-8 rounded-[2rem] border border-white/75 bg-white/72 p-5 shadow-xl shadow-indigo-950/5 backdrop-blur">
      <div className="flex flex-col justify-between gap-3 md:flex-row md:items-end">
        <div>
          <p className="text-sm font-black text-indigo-600">Konu tekrarı / anlatım içerikleri</p>
          <h2 className="mt-1 text-3xl font-black text-slate-900">Ders · Ünite · Konu düzeni</h2>
          <p className="mt-2 max-w-3xl font-semibold leading-7 text-slate-600">
            {courseReviewStats.totalReviews} konu tekrarı JSON içeriğinden gelir. Bunlar test soru havuzu değildir; anlatım ve hızlı tekrar kartlarıdır.
          </p>
        </div>
        <span className="rounded-2xl bg-indigo-50 px-4 py-3 text-sm font-black text-indigo-700">{courseReviewStats.examFocus} · {courseReviewStats.grade}. sınıf</span>
      </div>

      <div className="mt-5 grid gap-4">
        {lessonsToShow.map((lesson) => (
          <div key={lesson.lesson} className="rounded-[1.5rem] border border-slate-100 bg-white/78 p-4 shadow-sm">
            <h3 className="text-xl font-black text-slate-900">{lesson.lesson}</h3>
            <div className="mt-4 grid gap-3 lg:grid-cols-2">
              {lesson.units.map((unit) => (
                <div key={`${lesson.lesson}-${unit.unit}`} className="rounded-3xl bg-slate-50/80 p-4">
                  <p className="text-sm font-black text-slate-500">Ünite</p>
                  <h4 className="mt-1 font-black text-slate-900">{unit.unit}</h4>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {unit.topics.map((review) => (
                      <button
                        key={review.id}
                        type="button"
                        onClick={() => review.appTopic && onTopic(review.appTopic)}
                        disabled={!review.appTopic}
                        className="button-pop rounded-full bg-white px-3 py-2 text-sm font-black text-slate-700 shadow-sm ring-1 ring-slate-100 disabled:cursor-not-allowed disabled:opacity-55"
                      >
                        {review.topic}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

function getFocusedSubject(state, filter) {
  if (filter !== "all") return subjects.find((subject) => subject.id === filter) || subjects[0];
  return subjects.find((subject) => getSubjectIslandStats(state, subject).nextTopic) || subjects[0];
}

function getSubjectIslandStats(state, subject) {
  const subjectTopics = topics.filter((topic) => topic.subjectId === subject.id);
  const completed = subjectTopics.filter((topic) => state.completedTopics.includes(topic.id));
  const unlocked = subjectTopics.filter((topic) => isTopicUnlocked(state, topic));
  const nextTopic = subjectTopics.find((topic) => isTopicUnlocked(state, topic) && !state.completedTopics.includes(topic.id));
  const totalXp = subjectTopics.reduce((sum, topic) => sum + topic.xp, 0);
  const completedTaskCount = subjectTopics.reduce((sum, topic) => sum + getTopicTaskProgress(state, topic).doneCount, 0);
  const totalTaskCount = subjectTopics.length * topicTasks.length;
  const progress = subjectTopics.length ? Math.round((completed.length / subjectTopics.length) * 100) : 0;
  const taskProgress = totalTaskCount ? Math.round((completedTaskCount / totalTaskCount) * 100) : 0;
  return {
    topics: subjectTopics,
    completedCount: completed.length,
    unlockedCount: unlocked.length,
    activeCount: subjectTopics.filter((topic) => isTopicUnlocked(state, topic) && !state.completedTopics.includes(topic.id)).length,
    nextTopic,
    nextTask: nextTopic ? getNextTaskForTopic(state, nextTopic) : null,
    remainingCount: Math.max(subjectTopics.length - completed.length, 0),
    totalXp,
    progress,
    taskProgress,
    completedTaskCount,
    totalTaskCount,
    rewardCount: Math.floor(subjectTopics.length / 3),
    finalReady: completed.length === subjectTopics.length,
  };
}

function getTopicTaskProgress(state, topic) {
  const completedTasks = Array.isArray(state?.completedTasks) ? state.completedTasks : [];
  const doneTasks = topicTasks.filter((task) => completedTasks.includes(`${topic.id}:${task.id}`));
  return {
    doneCount: doneTasks.length,
    totalCount: topicTasks.length,
    progress: topicTasks.length ? Math.round((doneTasks.length / topicTasks.length) * 100) : 0,
    nextTask: topicTasks.find((task) => !completedTasks.includes(`${topic.id}:${task.id}`)) || null,
  };
}

function getNextTaskForTopic(state, topic) {
  return getTopicTaskProgress(state, topic).nextTask || topicTasks[topicTasks.length - 1];
}

function getLearningPathOverview(state) {
  const subjectStats = subjects.map((subject) => ({ subject, stats: getSubjectIslandStats(state, subject) }));
  const completedTopics = subjectStats.reduce((sum, item) => sum + item.stats.completedCount, 0);
  const totalTopics = topics.length;
  const totalXp = subjectStats.reduce((sum, item) => sum + item.stats.totalXp, 0);
  const completedTasks = subjectStats.reduce((sum, item) => sum + item.stats.completedTaskCount, 0);
  const totalTasks = subjectStats.reduce((sum, item) => sum + item.stats.totalTaskCount, 0);
  const nextSubjectRoute = subjectStats.find((item) => item.stats.nextTopic) || subjectStats[0];
  const strongestSubject = [...subjectStats].sort((a, b) => b.stats.progress - a.stats.progress)[0] || subjectStats[0];
  return {
    subjectStats,
    totalTopics,
    completedTopics,
    remainingTopics: Math.max(totalTopics - completedTopics, 0),
    totalXp,
    completedTasks,
    totalTasks,
    topicProgress: totalTopics ? Math.round((completedTopics / totalTopics) * 100) : 0,
    taskProgress: totalTasks ? Math.round((completedTasks / totalTasks) * 100) : 0,
    nextSubjectRoute,
    strongestSubject,
  };
}

function LearningPathHeader({ focusedSubject, focusedStats, overview, filter, onFilter }) {
  const FocusIcon = focusedSubject.icon;
  const nextTopic = focusedStats.nextTopic;
  const nextTask = focusedStats.nextTask;
  const progressBySubject = Object.fromEntries(overview.subjectStats.map((item) => [item.subject.id, item.stats.progress]));
  return (
    <header className="kk-path-header">
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-stretch">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full bg-white/75 px-4 py-2 text-sm font-black text-slate-800 shadow-sm ring-1 ring-white/70 backdrop-blur">
            <MapBadgeIcon subject={focusedSubject} /> LGS çalışma rotası
          </div>
          <h1 className="mt-4 text-4xl font-black leading-tight text-slate-950 md:text-5xl">Ders Yolu</h1>
          <p className="mt-3 max-w-2xl text-lg font-semibold leading-8 text-slate-600">
            Her ders için kilitli sıra, konu içi görevler, mini test ve final hedefi aynı ekranda. Bugün ne çalışacağını düşünmeden sıradaki adıma gir.
          </p>
          <div className="kk-path-overview-grid">
            <PathSummaryTile label="Genel rota" value={`%${overview.topicProgress}`} detail={`${overview.completedTopics}/${overview.totalTopics} konu`} />
            <PathSummaryTile label="Görev ilerlemesi" value={`%${overview.taskProgress}`} detail={`${overview.completedTasks}/${overview.totalTasks} görev`} />
            <PathSummaryTile label="Kalan konu" value={overview.remainingTopics} detail={`${overview.totalXp} XP havuzu`} />
          </div>
        </div>
        <div className="kk-path-current-card rounded-[1.7rem] p-5">
          <div className="flex items-center gap-3">
            <div className="grid h-14 w-14 place-items-center rounded-2xl bg-slate-950 text-white"><FocusIcon size={28} /></div>
            <div>
              <p className="text-sm font-black text-slate-500">Bugünkü rota</p>
              <h2 className="text-2xl font-black">{focusedSubject.name}</h2>
            </div>
          </div>
          <div className="mt-4 rounded-2xl bg-white/70 p-4 ring-1 ring-slate-200/80">
            <p className="text-xs font-black uppercase tracking-[0.14em] text-slate-500">Sıradaki konu</p>
            <p className="mt-1 text-lg font-black text-slate-950">{nextTopic ? nextTopic.name : "Ders tamamlandı"}</p>
            <p className="mt-1 text-sm font-bold text-slate-500">{nextTask ? nextTask.title : "Final tekrarı ve deneme çözümü hazır."}</p>
          </div>
          <div className="mt-4 h-3 overflow-hidden rounded-full bg-slate-200">
            <div className="h-full rounded-full bg-slate-950 transition-all duration-500" style={{ width: focusedStats.progress + "%" }} />
          </div>
          <p className="mt-2 text-sm font-black text-slate-600">{focusedStats.completedCount}/{focusedStats.topics.length} konu · %{focusedStats.progress}</p>
        </div>
      </div>
      <div className="mt-6 flex gap-2 overflow-x-auto pb-1">
        {[{ id: "all", name: "Tümü" }, ...subjects].map((item) => (
          <button key={item.id} onClick={() => onFilter(item.id)} className={"kk-path-filter " + (filter === item.id ? "is-active" : "")}>
            <span>{item.name}</span>
            {item.id !== "all" ? <small>%{progressBySubject[item.id] || 0}</small> : null}
          </button>
        ))}
      </div>
    </header>
  );
}

function PathSummaryTile({ label, value, detail }) {
  return (
    <div className="kk-path-summary-tile">
      <p>{label}</p>
      <strong>{value}</strong>
      <span>{detail}</span>
    </div>
  );
}

function LearningPathLayout({ children, side }) {
  return (
    <div className="mt-7 grid gap-6 xl:grid-cols-[minmax(0,1fr)_320px] xl:items-start">
      <main className="min-w-0 space-y-7">{children}</main>
      <aside className="min-w-0 xl:sticky xl:top-6">{side}</aside>
    </div>
  );
}

function SubjectIslandCard({ subject, state, onTopic }) {
  const stats = getSubjectIslandStats(state, subject);
  const Icon = subject.icon;
  const nextTaskTitle = stats.nextTask?.title || "Final tekrarı";
  return (
    <section className="kk-island-card">
      <div className="kk-island-hero">
        <div className="relative z-10 grid gap-5 lg:grid-cols-[1fr_260px] lg:items-center">
          <div>
            <div className="flex items-center gap-3">
              <div className="kk-island-icon-box grid h-16 w-16 place-items-center rounded-[1.35rem] bg-slate-950 text-white shadow-lg shadow-slate-950/10"><Icon size={34} /></div>
              <div>
                <p className="text-sm font-black uppercase tracking-[0.16em] text-slate-500">Ders rotası</p>
                <h2 className="text-3xl font-black text-slate-950 md:text-4xl">{subject.name}</h2>
              </div>
            </div>
            <p className="mt-4 max-w-2xl font-bold leading-7 text-slate-600">
              {stats.topics.length} konu, {topicTasks.length} görev tipi ve final kontrolü. Sıradaki aksiyon: <b>{stats.nextTopic ? `${stats.nextTopic.name} · ${nextTaskTitle}` : "ders finali"}</b>.
            </p>
          </div>
          <IslandProgressCard stats={stats} />
        </div>
      </div>
      <PathRoute subject={subject} stats={stats} state={state} onTopic={onTopic} />
    </section>
  );
}

function IslandProgressCard({ stats }) {
  return (
    <div className="kk-island-progress-card rounded-[1.6rem] bg-white p-4 text-slate-950 shadow-inner backdrop-blur">
      <div className="flex items-end justify-between gap-3">
        <div>
          <p className="text-sm font-black text-slate-500">Ders ilerlemesi</p>
          <p className="text-4xl font-black">%{stats.progress}</p>
        </div>
        <Award size={34} className="text-slate-900" />
      </div>
      <div className="mt-4 h-3 overflow-hidden rounded-full bg-slate-200">
        <div className="h-full rounded-full bg-slate-950 shadow-lg" style={{ width: stats.progress + "%" }} />
      </div>
      <p className="mt-3 text-sm font-black text-slate-600">{stats.completedCount}/{stats.topics.length} konu · %{stats.taskProgress} görev</p>
    </div>
  );
}

function PathRoute({ subject, stats, state, onTopic }) {
  return (
    <div className="kk-path-route">
      <div className="kk-route-line" />
      {stats.topics.map((topic, index) => (
        <div key={topic.id} className="contents">
          <TopicNodeCard topic={topic} index={index} state={state} onClick={() => onTopic(topic)} />
          {(index + 1) % 3 === 0 ? <RewardNode subject={subject} index={index} unlocked={index < stats.unlockedCount} /> : null}
        </div>
      ))}
      <FinalBossNode subject={subject} stats={stats} />
    </div>
  );
}

function TopicNodeCard({ topic, index, state, onClick }) {
  const unlocked = isTopicUnlocked(state, topic);
  const done = state.completedTopics.includes(topic.id);
  const active = unlocked && !done;
  const taskStats = getTopicTaskProgress(state, topic);
  const progress = Math.max(topicProgress(state, topic.id), taskStats.progress);
  const sideClass = index % 2 === 0 ? "is-left" : "is-right";
  const status = done ? "completed" : active ? "active" : "locked";
  const actionLabel = done ? "Tekrar et" : active ? `${taskStats.nextTask?.title || "Devam et"} aç` : "Kilitli";
  return (
    <button type="button" onClick={onClick} className={"kk-topic-node " + sideClass + " " + status} aria-label={`${topic.name} konusunu aç`}>
      <div className="kk-topic-orb">
        {done ? <Check size={24} /> : unlocked ? <Star size={23} /> : <Lock size={22} />}
      </div>
      <div className="min-w-0 flex-1 text-left">
        <div className="flex flex-wrap items-center gap-2">
          <span className="kk-node-status">{done ? "Tamamlandı" : active ? "Şu an buradasın" : "Kilitli"}</span>
          <span className="kk-node-xp">+{topic.xp} XP</span>
        </div>
        <h3 className="mt-2 text-xl font-black text-slate-900">{topic.name}</h3>
        <p className="mt-1 text-sm font-bold text-slate-500">{topic.minutes} dk · {topic.difficulty} · {taskStats.doneCount}/{taskStats.totalCount} görev</p>
        <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-200/80">
          <div className="h-full rounded-full bg-slate-950 transition-all duration-500" style={{ width: progress + "%" }} />
        </div>
        {unlocked ? <p className="mt-3 text-sm font-black text-slate-900">{actionLabel}</p> : null}
        {!unlocked ? <p className="mt-3 text-sm font-bold text-slate-500">Önce önceki konuyu tamamla.</p> : null}
      </div>
    </button>
  );
}

function RewardNode({ subject, index, unlocked }) {
  return (
    <div className="kk-reward-node">
      <div className={"kk-reward-card " + (unlocked ? "is-open" : "")}>
        <div className="coin-spin grid h-12 w-12 place-items-center rounded-2xl bg-gradient-to-br from-yellow-200 to-orange-400 text-yellow-900 shadow-lg shadow-orange-300/30"><Gift size={24} /></div>
        <div>
          <p className="text-sm font-black text-amber-700">Bonus Sandık</p>
          <h3 className="font-black text-slate-900">{index + 1}. durak ödülü</h3>
          <p className="text-sm font-bold text-slate-500">{unlocked ? "Açılmaya hazır" : subject.short + " yolunda ilerle"}</p>
        </div>
      </div>
    </div>
  );
}

function FinalBossNode({ subject, stats }) {
  return (
    <div className="kk-final-node">
      <div className={"kk-final-card " + (stats.finalReady ? "is-ready" : "")}>
        <div className="grid h-14 w-14 place-items-center rounded-2xl bg-gradient-to-br from-violet-600 to-indigo-600 text-white shadow-xl shadow-violet-400/25"><Trophy size={26} /></div>
        <div>
          <p className="text-sm font-black text-violet-700">Final Görevi</p>
          <h3 className="text-xl font-black text-slate-900">{subject.name} Adası finali</h3>
          <p className="text-sm font-bold text-slate-500">{stats.finalReady ? "Final sandığı açıldı." : stats.remainingCount + " konu sonra final açılır."}</p>
        </div>
      </div>
    </div>
  );
}

function LearningSidebarPanel({ subject, stats, overview, onTopic }) {
  const Icon = subject.icon;
  const finalSteps = Math.max(stats.remainingCount, 0);
  const nextTopic = stats.nextTopic;
  const nextTask = stats.nextTask;
  return (
    <div className="kk-learning-panel">
      <div className="kk-learning-selected-card rounded-[1.7rem] p-5">
        <div className="flex items-center gap-3">
          <div className="grid h-12 w-12 place-items-center rounded-2xl bg-slate-950 text-white"><Icon size={26} /></div>
          <div>
            <p className="text-sm font-black text-slate-500">Seçili ders</p>
            <h2 className="text-2xl font-black">{subject.name}</h2>
          </div>
        </div>
        <div className="mt-4 h-3 overflow-hidden rounded-full bg-slate-200">
          <div className="h-full rounded-full bg-slate-950" style={{ width: stats.progress + "%" }} />
        </div>
        <p className="mt-2 text-sm font-black text-slate-600">{stats.completedCount}/{stats.topics.length} konu tamamlandı</p>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <PathStatCard label="Kalan konu" value={stats.remainingCount} />
        <PathStatCard label="Toplam XP" value={stats.totalXp} />
        <PathStatCard label="Görev" value={`${stats.completedTaskCount}/${stats.totalTaskCount}`} />
        <PathStatCard label="Finale" value={finalSteps} />
      </div>

      <div className="kk-ai-map-card">
        <div className="flex items-center gap-2 font-black text-slate-900"><Bot size={20} className="text-slate-800" /> Derslit önerisi</div>
        <p className="mt-2 text-sm font-semibold leading-6 text-slate-600">
          {nextTopic ? `Bugün ${nextTopic.name} içinde ${nextTask?.title || "sıradaki görev"} ile başla. Sonunda 5 soruluk mini test çöz.` : "Bu ders tamamlanmış. Final tekrarını çözerek bilgiyi taze tut."}
        </p>
        <PrimaryButton disabled={!stats.nextTopic} onClick={onTopic} className="mt-4 w-full">Sıradaki adıma git</PrimaryButton>
      </div>

      <div className="kk-today-plan-card">
        <div className="flex items-center gap-2 font-black text-slate-950"><Target size={19} /> 20 dakikalık plan</div>
        {[
          ["1", nextTopic ? nextTopic.name : "Final tekrar", nextTask?.title || "Kısa tekrar"],
          ["2", "Mini test", "5 soru, yanlışları anında kapat"],
          ["3", "Yanlış avı", "Eski hatalardan 2 tanesini temizle"],
        ].map(([step, title, detail]) => (
          <div key={step} className="kk-plan-row">
            <span>{step}</span>
            <div>
              <strong>{title}</strong>
              <p>{detail}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="kk-map-tip-card">
        <MessageCircle size={22} className="text-slate-800" />
        <p className="font-black text-slate-900">Genel durum: %{overview.topicProgress}</p>
        <p className="text-sm font-semibold leading-6 text-slate-500">En iyi ders: {overview.strongestSubject?.subject?.short}. Sıradaki açık rota: {overview.nextSubjectRoute?.subject?.short}.</p>
      </div>
    </div>
  );
}

function PathStatCard({ label, value }) {
  return (
    <div className="rounded-[1.35rem] bg-white/76 p-4 shadow-sm ring-1 ring-white/70 backdrop-blur">
      <p className="text-2xl font-black text-slate-900">{value}</p>
      <p className="text-xs font-black uppercase tracking-[0.08em] text-slate-500">{label}</p>
    </div>
  );
}

function IslandTransitionCard({ subject, nextSubject }) {
  return (
    <div className="kk-island-transition">
      <Medal size={24} className="text-indigo-600" />
      <p><strong>{subject.short} yolundan sonra</strong> yeni ada açılır: {nextSubject.name}</p>
    </div>
  );
}

function MapBadgeIcon({ subject }) {
  const Icon = subject.icon;
  return <Icon size={16} />;
}
export function TopicDetailPage() {
  const game = useGame();
  const navigate = useNavigate();
  const { id } = useParams();
  const topic = getTopic(id);
  const subject = subjectOf(topic);
  const progress = topicProgress(game.state, topic.id);

  return (
    <section className="page-enter">
      <div className={`kk-topic-detail-hero rounded-[2rem] bg-gradient-to-br ${subject.color} p-6 text-white shadow-2xl shadow-indigo-500/20`}>
        <p className="font-bold text-white/80">{subject.name} · 8. sınıf</p>
        <h1 className="mt-2 text-4xl font-black">{topic.name}</h1>
        <p className="mt-3 max-w-2xl font-semibold text-white/85">Kısa anlatım, örnekler ve seviye seviye testlerle konuyu tamamla.</p>
        <div className="mt-5 grid gap-3 sm:grid-cols-4">
          {[`%${progress} tamamlandı`, `+${topic.xp} XP`, `${topic.minutes} dakika`, topic.difficulty].map((item) => <div key={item} className="kk-topic-hero-metric rounded-2xl bg-white/18 p-3 font-black">{item}</div>)}
        </div>
        <PrimaryButton onClick={() => navigate(`/app/lesson/${topic.id}/mini-anlatim`)} className="mt-6 bg-white text-indigo-700 shadow-none">Derse Başla</PrimaryButton>
      </div>
      <div className="mt-6 grid gap-4 md:grid-cols-2">
        {topicTasks.map((task, index) => {
          const done = game.state.completedTasks.includes(`${topic.id}:${task.id}`);
          const previousDone = index === 0 || game.state.completedTasks.includes(`${topic.id}:${topicTasks[index - 1].id}`);
          return <TaskCard key={task.id} task={task} done={done} open={previousDone} onClick={() => previousDone && navigate(index < 2 ? `/app/lesson/${topic.id}/${task.id}` : `/app/quiz/${topic.id}?task=${task.id}`)} />;
        })}
      </div>
    </section>
  );
}

function TaskCard({ task, done, open, onClick }) {
  return (
    <button onClick={onClick} className={`button-pop rounded-3xl border p-5 text-left shadow-sm ${done ? "border-green-100 bg-gradient-to-br from-green-50 to-emerald-100 text-green-900" : open ? "premium-card" : "border-slate-200 bg-white/45 text-slate-400 backdrop-blur"}`}>
      <div className="flex items-center justify-between gap-3">
        <div>
          <h3 className="text-lg font-black">{task.title}</h3>
          <p className="mt-1 text-sm font-bold text-slate-500">{task.description}</p>
          <p className="mt-2 text-sm font-black">{task.minutes} dk · +{task.xp} XP</p>
        </div>
        <span className={`rounded-2xl px-3 py-2 text-sm font-black ${done ? "bg-green-600 text-white" : open ? "bg-indigo-100 text-indigo-700" : "bg-slate-200 text-slate-500"}`}>{done ? "tamamlandı" : open ? "açık" : "kilitli"}</span>
      </div>
    </button>
  );
}

export function LessonPage() {
  const game = useGame();
  const navigate = useNavigate();
  const { topicId, lessonId } = useParams();
  const topic = getTopic(topicId);
  const subject = subjectOf(topic);
  const content = getCourseReviewTopicContent(topic) || topicContents[topic.id] || Object.values(topicContents).find((item) => item.topic === topic.name);
  const deck = lessons[topicId] || lessons["fiilde-cati"];
  const [index, setIndex] = useState(0);
  const [answer, setAnswer] = useState("");
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const card = deck.cards[index];
  const progress = Math.round(((index + 1) / deck.cards.length) * 100);
  const isQuestion = card.type === "question";
  const correct = answer && answer === card.correctAnswer;
  const wrong = answer && answer !== card.correctAnswer;

  function next() {
    if (index === deck.cards.length - 1 || card.type === "startQuiz") {
      game.completeTask(topicId, lessonId || "mini-anlatim");
      game.award(20, 6);
      navigate(`/app/quiz/${topicId}`);
      return;
    }
    setAnswer("");
    setIndex(index + 1);
  }

  return (
    <section className="page-enter kk-lesson-page mx-auto max-w-3xl rounded-[2.25rem] bg-white/35 p-3 backdrop-blur">
      <div className="flex items-center justify-between">
        <Link to={`/app/topic/${topicId}`} className="font-black text-slate-500">Konuya dön</Link>
        <div className="flex gap-2"><HeartCounter count={game.state.hearts} /><span className="rounded-2xl bg-indigo-50 px-3 py-2 font-black text-indigo-700">+20 XP</span></div>
      </div>
      <div className="mt-5 h-4 overflow-hidden rounded-full bg-slate-200">
        <div className="h-full rounded-full bg-gradient-to-r from-green-400 to-violet-400" style={{ width: `${progress}%` }} />
      </div>
      {content ? <LessonContentBrief content={content} topic={topic} /> : null}
      <div className="mt-5 grid gap-3 sm:grid-cols-3">
        <button type="button" onClick={() => navigate(`/app/quiz/${topicId}?count=5`)} className="button-pop rounded-2xl border border-white/70 bg-white/82 px-4 py-3 text-sm font-black text-indigo-700 shadow-sm backdrop-blur hover:bg-indigo-600 hover:text-white">
          Mini teste geç
        </button>
        <button type="button" onClick={() => navigate(`/app/coach?topic=${encodeURIComponent(topic.name)}`)} className="button-pop rounded-2xl border border-white/70 bg-white/82 px-4 py-3 text-sm font-black text-violet-700 shadow-sm backdrop-blur hover:bg-violet-600 hover:text-white">
          Derslit ile anlat
        </button>
        <button type="button" onClick={() => navigate(`/app/quiz/${topicId}?count=5&mode=weakness`)} className="button-pop rounded-2xl border border-white/70 bg-white/82 px-4 py-3 text-sm font-black text-rose-700 shadow-sm backdrop-blur hover:bg-rose-600 hover:text-white">
          Yanlış avı çöz
        </button>
      </div>
      <div className={`premium-card mt-5 rounded-[2.35rem] p-8 shadow-2xl ${correct ? "bounce-good confetti-burst" : wrong ? "shake-bad" : ""}`}>
        <p className="text-sm font-black text-indigo-600">{topic.name} · Kart {index + 1}/{deck.cards.length}</p>
        <h1 className="mt-3 text-3xl font-black">{card.title}</h1>
        <p className="mt-4 text-lg font-semibold leading-8 text-slate-700">{card.text}</p>
        {card.example ? <div className="mt-5 rounded-3xl bg-gradient-to-br from-indigo-50 to-violet-50 p-5 font-black text-slate-800 shadow-inner">{card.example}</div> : null}
        {card.note ? <p className="mt-4 font-semibold text-slate-500">{card.note}</p> : null}
        {isQuestion ? (
          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            {card.options.map((option) => (
              <button key={option} disabled={Boolean(answer)} onClick={() => setAnswer(option)} className={`button-pop rounded-2xl border-2 p-4 font-black ${answer && option === card.correctAnswer ? "border-green-300 bg-gradient-to-r from-green-500 to-emerald-400 text-white shadow-lg shadow-green-300/30" : answer === option ? "border-rose-300 bg-rose-50 text-rose-700" : "border-white/80 bg-white/75 hover:border-indigo-300 hover:bg-indigo-50"}`}>
                {option}
              </button>
            ))}
          </div>
        ) : null}
        {answer ? <p className={`mt-4 rounded-2xl p-4 font-bold ${correct ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"}`}>{correct ? "Harika!" : card.explanation}</p> : null}
      </div>
      <div className="mt-6 grid gap-3 sm:grid-cols-[1fr_auto]">
        <PrimaryButton onClick={next} disabled={isQuestion && !answer} className="w-full">{card.type === "startQuiz" ? "Mini Test Başlat" : "Devam"}</PrimaryButton>
        <GhostButton onClick={() => setFeedbackOpen(true)} className="w-full sm:w-auto">Konu anlatımını bildir</GhostButton>
      </div>
      {feedbackOpen ? (
        <FeedbackModal
          content={{
            id: `lesson-${topic.id}`,
            kind: "lesson",
            lesson: subject.name,
            topic: topic.name,
            topicId: topic.id,
            summary: content?.miniSummary || content?.definition || deck.cards[0]?.text || "",
            keyPoints: content?.keyRules || content?.stepByStepMethod || [],
            example: content?.examples?.[0]?.caseText || deck.cards.find((item) => item.example)?.example || "",
            lgsTip: content?.lgsTips?.[0] || "",
            commonMistake: content?.commonMistakes?.[0] || "",
            quickCheck: content?.quickCheckQuestions?.[0]?.question || "",
          }}
          test={{ testType: "lesson", currentQuestionIndex: index, totalQuestions: deck.cards.length }}
          game={game}
          onClose={() => setFeedbackOpen(false)}
        />
      ) : null}
    </section>
  );
}

export function QuizPage() {
  const game = useGame();
  const navigate = useNavigate();
  const { quizId } = useParams();
  const [searchParams] = useSearchParams();
  const [quizSeed] = useState(() => Date.now());
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState("");
  const [answered, setAnswered] = useState({});
  const [stats, setStats] = useState({ correct: 0, wrong: 0, xp: 0 });
  const [feedbackQuestion, setFeedbackQuestion] = useState(null);
  const [startedAt] = useState(() => Date.now());
  const [now, setNow] = useState(() => Date.now());
  const timeoutHandledRef = useRef(false);
  const plan = usePlan(game.state);
  const selection = useMemo(() => {
    const common = {
      lesson: searchParams.get("lesson") || undefined,
      topicId: quizId || searchParams.get("topic") || undefined,
      difficulty: searchParams.get("difficulty") || undefined,
      count: searchParams.get("count") || (quizId === "mixed" ? 20 : 5),
      seed: `${quizId}-${searchParams.toString()}-${quizSeed}`,
    };
    if (searchParams.get("mode") === "weakness") {
      return selectQuestions(selectNextBestQuestions(game.state, common));
    }
    return selectQuestions({
      grade: game.state.grade,
      ...common,
      excludeIds: game.state.solvedQuestionIds || [],
    });
  }, [game.state, quizId, searchParams, quizSeed]);
  const quizQuestions = selection.questions;
  const notEnough = !selection.hasEnough;
  const question = quizQuestions[index];
  const totalSeconds = quizQuestions.length ? quizQuestions.length * 3 * 60 : null;
  const timeLeft = totalSeconds === null ? null : Math.max(0, totalSeconds - Math.floor((now - startedAt) / 1000));

  useEffect(() => {
    if (!question || totalSeconds === null || timeLeft <= 0) return undefined;
    const timer = window.setInterval(() => {
      setNow(Date.now());
    }, 1000);
    return () => window.clearInterval(timer);
  }, [question, totalSeconds, timeLeft]);

  useEffect(() => {
    if (!question || timeLeft !== 0 || timeoutHandledRef.current) return;
    timeoutHandledRef.current = true;
    finishQuizNow(true);
    // finishQuizNow intentionally reads the current quiz snapshot when the timer reaches zero.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [question, timeLeft]);

  if (!plan.canStartTest) {
    return (
      <section className="page-enter mx-auto max-w-3xl">
        <div className="kk-test-limit-card premium-card rounded-[2rem] p-6 text-center">
          <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-indigo-950 text-white">
            <Lock size={24} />
          </div>
          <PremiumBadge user={game.state} />
          <h1 className="mt-4 text-3xl font-black text-slate-950">Bugünkü ücretsiz test hakkın doldu</h1>
          <p className="mx-auto mt-3 max-w-xl font-semibold leading-7 text-slate-600">
            Ücretsiz planda günde {plan.dailyTestLimit} test çözebilirsin. KonuKazan+ ile test limiti kalkar ve zor seviye pratiklere kesintisiz devam edersin.
          </p>
          <div className="mt-6 grid gap-3 sm:grid-cols-2">
            <PrimaryButton onClick={() => navigate("/app/plus?feature=unlimited_tests")}>{PLUS_COIN_COST} Coin ile Plus'a Geç</PrimaryButton>
            <GhostButton onClick={() => navigate("/app/dashboard")}>Dashboard'a Dön</GhostButton>
          </div>
        </div>
      </section>
    );
  }

  if (!question) {
    return (
      <section className="page-enter mx-auto max-w-2xl">
        <div className="premium-card rounded-[2rem] p-6 text-center">
          <h1 className="text-3xl font-black">Bu filtreyle soru bulunamadı</h1>
          <p className="mt-2 font-semibold text-slate-500">Ders, konu veya soru sayısını değiştirerek tekrar dene.</p>
          <PrimaryButton onClick={() => navigate("/app/tests")} className="mt-5">Testlere Dön</PrimaryButton>
        </div>
      </section>
    );
  }
  const isCorrect = selected && selected === question.correctAnswer;
  const isWrong = selected && selected !== question.correctAnswer;

  function choose(option) {
    if (selected) return;
    setSelected(option);
    setAnswered((current) => ({ ...current, [question.id]: option }));
    if (option === question.correctAnswer) {
      setStats((current) => ({ ...current, correct: current.correct + 1, xp: current.xp + question.xpReward }));
    } else {
      setStats((current) => ({ ...current, wrong: current.wrong + 1 }));
      game.loseHeart();
      game.addWrong(question, option);
    }
  }

  function finishQuizNow(timedOut = false) {
    const dailyQuestId = searchParams.get("dailyQuest");
    const dailyQuest = dailyQuestId ? dailyQuestsFor(game).find((quest) => quest.id === dailyQuestId) : null;
    const reviewWrongId = searchParams.get("reviewWrong");
    const finalAnswered = { ...answered };
    if (question && selected) finalAnswered[question.id] = selected;
    const finalCorrect = quizQuestions.filter((item) => finalAnswered[item.id] === item.correctAnswer).length;
    const finalWrong = quizQuestions.filter((item) => finalAnswered[item.id] && finalAnswered[item.id] !== item.correctAnswer).length;
    const topicResults = Object.values(quizQuestions.reduce((map, item) => {
      const current = map[item.topicId] || { topicId: item.topicId, topic: item.topic, lesson: item.lesson, grade: item.grade, total: 0, correct: 0 };
      map[item.topicId] = {
        ...current,
        total: current.total + 1,
        correct: current.correct + (finalAnswered[item.id] === item.correctAnswer ? 1 : 0),
      };
      return map;
    }, {}));
    const result = {
      topicId: quizId,
      total: quizQuestions.length,
      correct: finalCorrect,
      wrong: finalWrong,
      xp: stats.xp,
      coins: Math.max(10, Math.round(stats.xp / 3)),
      percent: Math.round((finalCorrect / quizQuestions.length) * 100),
      questionIds: quizQuestions.map((item) => item.id),
      topicResults,
      timedOut,
    };
    game.finishQuiz(result);
    if (reviewWrongId && result.percent >= 60) game.markWrongFixed(reviewWrongId);
    if (dailyQuest && !timedOut) game.completeDailyQuest(dailyQuest);
    game.completeTask(quizId, searchParams.get("task") || "zor-test");
    navigate("/app/results");
  }

  function next() {
    if (index === quizQuestions.length - 1) {
      finishQuizNow(false);
      return;
    }
    setSelected("");
    setIndex(index + 1);
  }

  return (
    <TestLayout
      side={
        <TestSummaryPanel
          current={index + 1}
          total={quizQuestions.length}
          correct={stats.correct}
          wrong={stats.wrong}
          hearts={game.state.hearts}
          coins={game.state.coins}
          xpReward={question.xpReward}
          question={question}
          timeLeft={timeLeft}
        />
      }
    >
      <TestTopbar question={question} game={game} timeLeft={timeLeft} />
      <QuestionProgress current={index + 1} total={quizQuestions.length} timeLeft={timeLeft} />
      {notEnough ? (
        <div className="kk-test-warning">
          Bu filtrede {selection.available} soru var. Test, bulunan sorularla başlatıldı.
        </div>
      ) : null}
      <QuestionMetaCard question={question} />
      <QuestionCard
        question={question}
        selected={selected}
        isCorrect={isCorrect}
        isWrong={isWrong}
        onChoose={choose}
        onFeedback={() => setFeedbackQuestion(question)}
      />
      <ExplanationPanel question={question} selected={selected} isCorrect={Boolean(isCorrect)} />
      <QuestionActions
        selected={selected}
        isLast={index === quizQuestions.length - 1}
        onRepeat={() => navigate("/app/lesson/" + question.topicId + "/mini-anlatim")}
        onHint={() => navigate(`/app/coach?topic=${encodeURIComponent(question.topic)}`)}
        onNext={next}
      />
      {game.state.hearts <= 0 ? <Modal title="Kalplerin bitti" confirmText="Mağazaya git" onConfirm={() => navigate("/app/shop")}>Biraz bekle veya coin ile ek kalp al.</Modal> : null}
      {feedbackQuestion ? (
        <FeedbackModal
          question={feedbackQuestion}
          test={{ testType: searchParams.get("type") || quizId || "quiz", currentQuestionIndex: index, totalQuestions: quizQuestions.length }}
          game={game}
          onClose={() => setFeedbackQuestion(null)}
        />
      ) : null}
    </TestLayout>
  );
}

function TestLayout({ children, side }) {
  return (
    <section className="page-enter kk-test-shell mx-auto grid max-w-[1220px] gap-6 pb-8 xl:grid-cols-[minmax(0,900px)_280px] xl:items-start">
      <div className="min-w-0 space-y-5">{children}</div>
      <aside className="min-w-0 xl:sticky xl:top-6">{side}</aside>
    </section>
  );
}

function TestTopbar({ question, game, timeLeft }) {
  return (
    <div className="kk-test-topbar">
      <div className="flex min-w-0 items-center gap-3">
        <div className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-indigo-600 via-violet-400 to-violet-600 text-white shadow-lg shadow-indigo-500/20">
          <BookOpen size={22} />
        </div>
        <div className="min-w-0">
          <p className="text-xs font-black uppercase tracking-[0.14em] text-indigo-600">KonuKazan Test</p>
          <h1 className="truncate text-xl font-black text-slate-900">{question.topic} Testi</h1>
        </div>
      </div>
      <div className="flex flex-wrap items-center justify-end gap-2">
        <span className="kk-mini-chip"><Target size={16} /> {formatTimer(timeLeft)}</span>
        <span className="kk-mini-chip"><Flame size={16} /> {game.state.streak} seri</span>
        <HeartCounter count={game.state.hearts} />
        <CoinCounter count={game.state.coins} />
      </div>
    </div>
  );
}

function QuestionProgress({ current, total, timeLeft }) {
  const percent = Math.round((current / total) * 100);
  const remaining = Math.max(total - current, 0);
  return (
    <div className="kk-progress-card">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="font-black text-slate-700">Soru {current} / {total}</p>
        <p className="text-sm font-black text-slate-500">%{percent} tamamlandı · {remaining} soru kaldı · Süre {formatTimer(timeLeft)}</p>
      </div>
      <div className="mt-3 h-3 overflow-hidden rounded-full bg-slate-200/80 shadow-inner">
        <div className="h-full rounded-full bg-gradient-to-r from-indigo-600 via-violet-400 to-violet-500 shadow-lg shadow-violet-300/40 transition-all duration-500" style={{ width: percent + "%" }} />
      </div>
    </div>
  );
}

function QuestionMetaCard({ question }) {
  const items = [
    ["Kazanım", question.lesson + " · " + question.topic],
    ["Zorluk", question.difficulty],
    ["Ort. süre", (question.averageSolveTimeSec || 90) + " sn"],
    ["İçerik", (question.editorStatus || "Onaylandı") + " · " + (question.contentStatus || "Yayında")],
  ];
  return (
    <div className="kk-meta-card">
      <div className="flex items-center gap-2 font-black text-slate-700">
        <Target size={18} className="text-indigo-600" />
        Kazanım Bilgisi
      </div>
      <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
        {items.map(([label, value]) => (
          <div key={label} className="kk-meta-pill">
            <span>{label}</span>
            <strong>{value}</strong>
          </div>
        ))}
      </div>
    </div>
  );
}

function QuestionCard({ question, selected, isCorrect, isWrong, onChoose, onFeedback }) {
  const stateClass = isCorrect ? " bounce-good confetti-burst" : isWrong ? " shake-bad" : "";
  return (
    <div className={"kk-question-card" + stateClass}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="inline-flex rounded-full bg-indigo-50 px-4 py-2 text-sm font-black text-indigo-700 ring-1 ring-indigo-100">
          {question.grade} · {question.lesson} · {question.topic} · {question.difficulty}
        </div>
        <button type="button" onClick={onFeedback} className="button-pop inline-flex items-center gap-2 rounded-2xl border border-amber-200 bg-amber-50 px-3 py-2 text-sm font-black text-amber-700 shadow-sm hover:bg-amber-100">
          <Flag size={16} /> Geri Bildirim
        </button>
      </div>
      <h2 className="mt-5 max-w-3xl text-[clamp(1.25rem,2.6vw,1.8rem)] font-extrabold leading-[1.3] text-slate-900">
        {question.questionText}
      </h2>
      <div className="mt-7 grid gap-3">
        {question.options.map((option, optionIndex) => (
          <AnswerOption
            key={option}
            option={option}
            optionIndex={optionIndex}
            selected={selected}
            correctAnswer={question.correctAnswer}
            onChoose={onChoose}
          />
        ))}
      </div>
    </div>
  );
}

function AnswerOption({ option, optionIndex, selected, correctAnswer, onChoose }) {
  const isAnswered = Boolean(selected);
  const isCorrectOption = isAnswered && option === correctAnswer;
  const isSelectedWrong = isAnswered && selected === option && option !== correctAnswer;
  const letter = String.fromCharCode(65 + optionIndex);
  const stateClass = isCorrectOption ? "is-correct" : isSelectedWrong ? "is-wrong" : selected === option ? "is-selected" : "";

  return (
    <button
      type="button"
      disabled={isAnswered}
      onClick={() => onChoose(option)}
      className={"kk-answer-option " + stateClass}
    >
      <span className="kk-answer-letter">{letter}</span>
      <span className="min-w-0 flex-1">{option}</span>
      {isCorrectOption ? <span className="kk-answer-state"><Check size={16} /> Doğru cevap</span> : null}
      {isSelectedWrong ? <span className="kk-answer-state wrong">× Seçimin</span> : null}
    </button>
  );
}

function QuestionActions({ selected, isLast, onRepeat, onHint, onNext }) {
  return (
    <div className="kk-action-bar">
      <div className="flex flex-wrap gap-2">
        <GhostButton onClick={onRepeat}>Konuyu tekrar et</GhostButton>
        <GhostButton onClick={onHint}>İpucu al</GhostButton>
      </div>
      <PrimaryButton disabled={!selected} onClick={selected ? onNext : undefined} className={!selected ? "opacity-55" : ""}>
        {selected ? (isLast ? "Sonuçları gör" : "Sonraki soru") : "Kontrol et"}
      </PrimaryButton>
    </div>
  );
}

function ExplanationPanel({ question, selected, isCorrect }) {
  if (!selected) return null;
  const wrongReason = !isCorrect && question.wrongOptionAnalysis?.[selected];
  return (
    <div className={"kk-explanation-panel " + (isCorrect ? "is-correct" : "is-wrong")}>
      <div className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-white/70 text-indigo-700 shadow-sm">
        <Bot size={22} />
      </div>
      <div>
        <h3 className="text-xl font-black">{isCorrect ? "Doğru cevap" : "Çözüm"}</h3>
        <p className="mt-1 font-semibold leading-7">
          {isCorrect ? <>+{question.xpReward} XP kazandın. {question.explanation}</> : <>{question.explanation} Bunu yanlışlar listesine ekledik.</>}
        </p>
        {question.examTip ? <p className="mt-3 rounded-2xl bg-white/55 p-3 text-sm font-bold"><strong>Sınav ipucu:</strong> {question.examTip}</p> : null}
        {wrongReason ? <p className="mt-2 rounded-2xl bg-white/55 p-3 text-sm font-bold"><strong>Yanlış şık analizi:</strong> {wrongReason}</p> : null}
      </div>
    </div>
  );
}

function TestSummaryPanel({ current, total, correct, wrong, hearts, coins, xpReward, question, timeLeft }) {
  const remaining = Math.max(total - current, 0);
  const summary = [
    ["Doğru", correct, "text-green-600"],
    ["Yanlış", wrong, "text-rose-600"],
    ["Kalan", remaining, "text-indigo-600"],
  ];
  return (
    <div className="kk-test-summary">
      <div className="kk-test-summary-hero rounded-[1.6rem] bg-gradient-to-br from-indigo-600 via-violet-500 to-violet-600 p-5 text-white shadow-xl shadow-indigo-500/20">
        <p className="text-sm font-black text-white/75">Test özeti</p>
        <h2 className="mt-1 text-2xl font-black">{current}/{total}. soru</h2>
        <p className="mt-2 text-sm font-semibold text-white/80">{question.lesson} · {question.topic}</p>
      </div>
      <div className="grid grid-cols-3 gap-2">
        {summary.map(([label, value, color]) => (
          <div key={label} className="rounded-3xl bg-white/72 p-3 text-center shadow-sm ring-1 ring-white/70">
            <p className={"text-2xl font-black " + color}>{value}</p>
            <p className="text-xs font-black text-slate-500">{label}</p>
          </div>
        ))}
      </div>
      <div className="rounded-3xl bg-white/72 p-4 shadow-sm ring-1 ring-white/70">
        <p className="text-sm font-black text-slate-500">Kaynaklar</p>
        <div className="mt-3 grid gap-2">
          <div className="flex items-center justify-between font-black text-slate-700"><span>Kalp</span><span className="text-rose-600">{hearts}</span></div>
          <div className="flex items-center justify-between font-black text-slate-700"><span>Coin</span><span className="text-amber-600">{coins}</span></div>
          <div className="flex items-center justify-between font-black text-slate-700"><span>Sayaç</span><span className="text-violet-600">{formatTimer(timeLeft)}</span></div>
          <div className="flex items-center justify-between font-black text-slate-700"><span>Bu soru</span><span className="text-indigo-600">+{xpReward} XP</span></div>
        </div>
      </div>
      <div className="rounded-3xl bg-white/72 p-4 shadow-sm ring-1 ring-white/70">
        <div className="flex items-center gap-2 font-black text-slate-800"><Zap size={18} className="text-violet-600" /> Mini koç</div>
        <p className="mt-2 text-sm font-semibold leading-6 text-slate-500">Önce soru kökünü oku. Sonra seçenekleri tek tek ele. Emin değilsen konuyu tekrar et.</p>
      </div>
    </div>
  );
}

function FeedbackModal({ question, content, test, game, onClose }) {
  const [type, setType] = useState(question ? "wrong_answer" : "technical");
  const [message, setMessage] = useState("");
  const [userSuggestion, setUserSuggestion] = useState("");
  const [status, setStatus] = useState("");
  const [sending, setSending] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setStatus("");
    setSending(true);
    try {
      const payload = buildFeedbackPayload({
        type,
        message,
        userSuggestion,
        question,
        content,
        test,
        user: game.state,
        theme: "gunduz",
      });
      const result = await sendFeedback(payload);
      setStatus(result?.local ? "Geri bildirimin bu cihazda kaydedildi. İnceleme kuyruğuna alındı." : "Geri bildirimin gönderildi. Teşekkürler, en kısa sürede inceleyeceğiz.");
      window.setTimeout(onClose, 900);
    } catch (error) {
      setStatus(error.message || "Geri bildirim gönderilemedi. Lütfen daha sonra tekrar dene.");
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="fixed inset-0 z-[120] grid place-items-end bg-indigo-900/50 p-4 backdrop-blur-sm md:place-items-center">
      <form onSubmit={submit} className="w-full max-w-2xl rounded-[2rem] border border-[#e0e7ff] bg-[#F6FBFF] p-5 text-slate-900 shadow-2xl shadow-slate-950/12">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-2xl font-black">{content ? "Bu konu anlatımıyla ilgili geri bildirim gönder" : "Bu soruyla ilgili geri bildirim gönder"}</h2>
            <p className="mt-1 text-sm font-bold text-slate-500">
              Yanlış cevap, yetersiz açıklama, yazım hatası veya konu anlatımı hatası gördüysen bize bildir.
            </p>
          </div>
          <button type="button" onClick={onClose} className="grid h-10 w-10 place-items-center rounded-2xl bg-slate-100 font-black text-slate-600">×</button>
        </div>

        {question ? (
          <div className="mt-4 rounded-3xl bg-stone-100 p-4 text-sm font-bold text-slate-700">
            <span className="font-black text-indigo-600">{question.lesson} · {question.topic}</span>
            <p className="mt-1 line-clamp-2">{question.questionText}</p>
          </div>
        ) : null}

        {content ? (
          <div className="mt-4 rounded-3xl bg-stone-100 p-4 text-sm font-bold text-slate-700">
            <span className="font-black text-indigo-600">{content.lesson} · {content.topic}</span>
            <p className="mt-1 line-clamp-2">{content.summary || content.definition || "Konu anlatımı"}</p>
          </div>
        ) : null}

        <div className="mt-4 grid gap-3">
          <label className="grid gap-2 text-sm font-black">
            Sorun türü
            <select value={type} onChange={(event) => setType(event.target.value)} className="rounded-2xl border border-[#e0e7ff] bg-white p-3 font-bold text-slate-900 outline-neutral-400">
              {feedbackTypes.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
            </select>
          </label>
          <label className="grid gap-2 text-sm font-black">
            Mesaj
            <textarea
              value={message}
              onChange={(event) => setMessage(event.target.value)}
              maxLength={1200}
              rows={5}
              className="resize-none rounded-2xl border border-[#e0e7ff] bg-white p-4 font-semibold text-slate-900 outline-neutral-400 placeholder:text-slate-400"
              placeholder="Bu soruda neyin hatalı olduğunu yaz..."
            />
          </label>
          <label className="grid gap-2 text-sm font-black">
            Kendi cevabım / düşüncem
            <textarea
              value={userSuggestion}
              onChange={(event) => setUserSuggestion(event.target.value)}
              maxLength={500}
              rows={3}
              className="resize-none rounded-2xl border border-[#e0e7ff] bg-white p-4 font-semibold text-slate-900 outline-neutral-400 placeholder:text-slate-400"
              placeholder="Doğru cevap şu olmalı bence..."
            />
          </label>
        </div>

        {status ? <div className={`mt-4 rounded-2xl p-3 text-sm font-black ${status.includes("gönderildi") ? "bg-emerald-500/15 text-emerald-300" : "bg-rose-500/15 text-rose-300"}`}>{status}</div> : null}
        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          <GhostButton type="button" onClick={onClose}>Vazgeç</GhostButton>
          <PrimaryButton type="submit" disabled={sending}>{sending ? "Gönderiliyor..." : "Geri bildirimi gönder"}</PrimaryButton>
        </div>
      </form>
    </div>
  );
}

export function ResultsPage() {
  const game = useGame();
  const navigate = useNavigate();
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const result = game.state.lastResult || { total: 5, correct: 0, wrong: 0, xp: 0, coins: 0, percent: 0 };
  const weakTopics = quizWeakTopics(result);
  const mainWeakTopic = weakTopics.find((item) => item.wrong > 0) || weakTopics[0];
  return (
    <section className="page-enter mx-auto grid min-h-[80vh] max-w-5xl gap-5 xl:grid-cols-[minmax(0,1fr)_22rem] xl:items-start">
      <div className="confetti-burst game-hero w-full rounded-[2.35rem] p-8 text-center text-white">
        <div className="pulse-glow mx-auto grid h-20 w-20 place-items-center rounded-[1.6rem] bg-yellow-100 text-yellow-600"><Trophy size={42} fill="currentColor" /></div>
        <h1 className="mt-5 text-4xl font-black">Görev tamamlandı!</h1>
        <p className="mt-2 font-bold text-white/78">{result.correct}/{result.total} doğru · +{result.xp} XP · {result.coins} coin</p>
        <div className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-4">
          {[`${result.xp} XP`, `${result.correct} doğru`, `${result.wrong} yanlış`, `%${result.percent} başarı`].map((item) => <div key={item} className="glass-panel rounded-3xl p-4 font-black">{item}</div>)}
        </div>
        <div className="mt-6 rounded-3xl bg-white/18 p-4 font-black text-white">Serin {game.state.streak} güne çıktı!</div>
        {result.percent === 100 ? <div className="mt-3 rounded-3xl bg-yellow-300/90 p-4 font-black text-yellow-950">Yeni rozet: Hatasız Test</div> : null}
        <div className="mt-6 grid gap-3 sm:grid-cols-2">
          <PrimaryButton onClick={() => navigate("/app/dashboard")}>Devam et</PrimaryButton>
          <GhostButton onClick={() => navigate("/app/wrongs")}>Yanlışları çöz</GhostButton>
          <GhostButton onClick={() => navigate(`/app/topic/${result.topicId || "fiilde-cati"}`)}>Konuya dön</GhostButton>
          <GhostButton onClick={() => navigate(`/app/quiz/${result.topicId || "fiilde-cati"}`)}>Yeni test başlat</GhostButton>
        </div>
        <button type="button" onClick={() => setFeedbackOpen(true)} className="button-pop mt-4 inline-flex items-center justify-center gap-2 rounded-2xl border border-white/25 bg-white/12 px-5 py-3 font-black text-white backdrop-blur hover:bg-white/20">
          <Flag size={17} /> Testle ilgili geri bildirim gönder
        </button>
      </div>
      <aside className="space-y-4">
        <div className="premium-card rounded-[2rem] p-5">
          <div className="flex items-center gap-2 font-black text-slate-900"><Target size={20} className="text-indigo-600" /> Keskin analiz</div>
          {mainWeakTopic ? (
            <>
              <h2 className="mt-3 text-2xl font-black text-slate-900">{mainWeakTopic.topic}</h2>
              <p className="mt-2 font-bold leading-6 text-slate-500">{mainWeakTopic.recommendation}</p>
              <div className="mt-4 grid grid-cols-3 gap-2 text-center">
                <div className="rounded-2xl bg-indigo-50 p-3 font-black text-indigo-700">%{mainWeakTopic.percent}</div>
                <div className="rounded-2xl bg-rose-50 p-3 font-black text-rose-700">{mainWeakTopic.wrong} hata</div>
                <div className="rounded-2xl bg-violet-50 p-3 font-black text-violet-700">{mainWeakTopic.priority}</div>
              </div>
              <PrimaryButton onClick={() => navigate(`/app/quiz/${mainWeakTopic.topicId}?difficulty=all&count=5`)} className="mt-4 w-full">5 benzer soru çöz</PrimaryButton>
              <GhostButton onClick={() => navigate("/app/coach")} className="mt-2 w-full">Derslit ile analiz et</GhostButton>
            </>
          ) : (
            <p className="mt-3 font-bold text-slate-500">Bu test için yeterli konu verisi yok. Yeni test çözdükçe analiz keskinleşir.</p>
          )}
        </div>
        <div className="premium-card rounded-[2rem] p-5">
          <div className="flex items-center gap-2 font-black text-slate-900"><Lightbulb size={20} className="text-amber-500" /> 3 günlük rota</div>
          <div className="mt-4 space-y-3">
            {[
              ["Bugün", mainWeakTopic ? `${mainWeakTopic.topic} kısa anlatım + 5 soru` : "Bir hızlı test çöz"],
              ["Yarın", "Yanlış şık açıklamalarını oku ve benzer soru çöz"],
              ["3. gün", "Boss test ile konuyu kapat"],
            ].map(([day, task]) => (
              <div key={day} className="rounded-2xl bg-white/70 p-3 shadow-inner">
                <p className="text-xs font-black uppercase tracking-[0.1em] text-indigo-600">{day}</p>
                <p className="mt-1 font-bold text-slate-700">{task}</p>
              </div>
            ))}
          </div>
        </div>
      </aside>
      {feedbackOpen ? (
        <FeedbackModal
          question={null}
          test={{ testType: "results", currentQuestionIndex: 0, totalQuestions: result.total || 0 }}
          game={game}
          onClose={() => setFeedbackOpen(false)}
        />
      ) : null}
    </section>
  );
}

export function LegacyTestsPage() {
  const navigate = useNavigate();
  const [lesson, setLesson] = useState("turkce");
  const cards = [
    ["5 soruluk hızlı test", "fiilde-cati", "Hemen başla, XP kazan."],
    ["10 soruluk normal test", "sozcukte-anlam", "Daha geniş tekrar yap."],
    ["20 soruluk deneme", "mixed", "Karışık test modu."],
    ["Zor seviye test", "anlatim-bozuklugu", "Seçici sorular."],
    ["Yanlış tekrar testi", "fiilde-cati", "Yanlışlarını temizle."],
    ["LGS deneme modu", "exam", "Süreli veya süresiz LGS pratiği."],
  ];
  return (
    <section className="page-enter">
      <PageTitle title="Testler" subtitle="Ders, konu ve soru sayısına göre seçici LGS soruları başlat." />
      <div className="grid gap-3 md:grid-cols-4">
        <select value={lesson} onChange={(event) => setLesson(event.target.value)} className="rounded-2xl border-2 border-slate-100 bg-white p-4 font-black">
          {subjects.map((subject) => <option key={subject.id} value={subject.id}>{subject.name}</option>)}
        </select>
        {["Konu", "Soru sayısı"].map((filter) => <select key={filter} className="rounded-2xl border-2 border-slate-100 bg-white p-4 font-black"><option>{filter}</option></select>)}
      </div>
      <label className="mt-4 flex items-center gap-3 rounded-2xl bg-white p-4 font-black shadow-sm">
        <input type="checkbox" className="h-5 w-5" /> Sadece yanlış yaptıklarım
      </label>
      <div className="mt-6 grid gap-4 md:grid-cols-3">
        {cards.map(([title, quizId, detail]) => (
          <button key={title} onClick={() => navigate(quizId === "exam" ? "/app/exam" : `/app/quiz/${quizId}`)} className="button-pop rounded-3xl bg-white p-5 text-left shadow-sm">
            <div className="grid h-12 w-12 place-items-center rounded-2xl bg-indigo-100 text-indigo-700"><Target /></div>
            <h3 className="mt-5 text-xl font-black">{title}</h3>
            <p className="mt-2 font-bold text-slate-500">{detail}</p>
          </button>
        ))}
      </div>
    </section>
  );
}

const plusComparisonRows = [
  { key: FEATURES.UNLIMITED_TESTS, label: "Test hakkı", free: "Günde 3 test", plus: "Sınırsız test" },
  { key: FEATURES.AI_COACH, label: "Derslit koçluğu", free: "Temel yönlendirme", plus: "Kişisel öneri ve analiz" },
  { key: FEATURES.ADVANCED_STATS, label: "Performans analizi", free: "Özet metrikler", plus: "Zayıf konu ve trend analizi" },
  { key: FEATURES.PROFILE_THEMES, label: "Profil deneyimi", free: "Standart profil", plus: "Plus rozetleri ve özel vitrin" },
];

const plusFaq = [
  ["Ücretsiz kullanım kapanıyor mu?", "Hayır. KonuKazan ücretsiz kullanılmaya devam eder; Plus sadece daha yoğun çalışan öğrenciler için sınırları genişletir."],
  ["Gerçek para gerekiyor mu?", "Hayır. KonuKazan+ sadece platform içinde kazanılan 500 coin ile açılır; coinler gerçek parayla satın alınmaz."],
  ["Plus süresi bitince ne olur?", "Her 500 coin harcaması Plus üyeliği 1 ay açar veya aktif üyeliği 1 ay uzatır; çözülen test ve ilerleme verileri silinmez."],
];

export function PlusPage() {
  const game = useGame();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [coinPurchaseState, setCoinPurchaseState] = useState({ message: "", error: "" });
  const plan = usePlan(game.state);
  const featureKey = searchParams.get("feature");
  const focusedFeature = plusComparisonRows.find((item) => item.key === featureKey);
  const coinBalance = Number(game.state.coins || 0);
  const coinShortfall = Math.max(0, PLUS_COIN_COST - coinBalance);

  function buyPlusWithCoins() {
    const result = game.purchasePlusWithCoins();
    if (result.ok) {
      setCoinPurchaseState({ message: `${result.reason}. Bitiş: ${new Date(result.expiresAt).toLocaleDateString("tr-TR")}`, error: "" });
      return;
    }
    setCoinPurchaseState({ message: "", error: result.reason || "Bu işlem için yeterli coin yok." });
  }

  return (
    <section className="page-enter kk-plus-page mx-auto max-w-[1240px] pb-8">
      <div className="kk-plus-hero">
        <div className="min-w-0">
          <PremiumBadge user={game.state} />
          <p className="mt-5 text-sm font-black uppercase tracking-[0.14em] text-indigo-200">KonuKazan+ Premium</p>
          <h1>KonuKazan+'a geç, çalışma limitlerini kaldır.</h1>
          <p>
            Ücretsiz planı bozmadan; sınırsız test, gelişmiş analiz ve Derslit önerilerini gerçek para olmadan, sadece çalışarak kazandığın coinlerle aç.
          </p>
          {focusedFeature ? (
            <div className="kk-plus-focus-note">
              <Lock size={17} />
              <span>{focusedFeature.label} KonuKazan+ ile açılır.</span>
            </div>
          ) : null}
          <div className="kk-plus-focus-note">
            <CoinCounter count={coinBalance} />
            <span>{coinShortfall > 0 ? `Plus için ${coinShortfall} coin daha kazanmalısın.` : "500 coin hazır; Plus'ı 1 ay açabilirsin."}</span>
          </div>
          {coinPurchaseState.message ? (
            <div className="kk-plus-focus-note">
              <Clock size={17} />
              <span>{coinPurchaseState.message}</span>
            </div>
          ) : null}
          {coinPurchaseState.error ? (
            <div className="kk-plus-focus-note is-error">
              <AlertTriangle size={17} />
              <span>{coinPurchaseState.error}</span>
            </div>
          ) : null}
          <div className="mt-6 flex flex-wrap gap-3">
            <PrimaryButton onClick={buyPlusWithCoins} className="bg-white text-indigo-700 hover:bg-white">
              {plan.isPlus ? `${PLUS_COIN_COST} Coin ile 1 Ay Uzat` : `${PLUS_COIN_COST} Coin ile Plus'a Geç`}
            </PrimaryButton>
            <GhostButton onClick={() => navigate("/app/dashboard")} className="border-white/25 bg-white/12 text-white hover:bg-white/20">Ücretsiz Devam Et</GhostButton>
          </div>
        </div>
        <PlanStatusCard game={game} />
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <PlusPricingCard
          title="Ücretsiz"
          price="Ücretsiz"
          detail="KonuKazan'ın temel çalışma akışı açık kalır."
          active={!plan.isPlus}
          features={["Günde 3 test hakkı", "Ders yolu ve konu anlatımları", "Temel profil ve lig takibi", "Özet istatistikler"]}
          actionLabel="Ücretsiz Devam Et"
          onAction={() => navigate("/app/dashboard")}
        />
        <PlusPricingCard
          title="KonuKazan+"
          price={`${PLUS_COIN_COST} coin / ay`}
          detail="Yoğun LGS çalışması için limitsiz ve daha kişisel deneyim. Coinler sadece test, görev ve sandık ödüllerinden kazanılır."
          featured
          active={plan.isPlus}
          features={["Sınırsız test çözümü", "Derslit kişisel koçluk kapısı", "Gelişmiş zayıf konu analizi", "Plus üyelik rozeti ve vitrin"]}
          actionLabel={plan.isPlus ? `${PLUS_COIN_COST} Coin ile 1 Ay Uzat` : `${PLUS_COIN_COST} Coin ile Aç`}
          onAction={buyPlusWithCoins}
        />
      </div>

      <div className="mt-6 grid gap-5 xl:grid-cols-[minmax(0,1fr)_360px]">
        <PlusComparisonTable rows={plusComparisonRows} plan={plan} />
        <aside className="space-y-4">
          <LockedFeature game={game} featureKey={FEATURES.ADVANCED_STATS} featureLabel="Gelişmiş performans analizi">
            <div className="kk-plus-preview-card">
              <BarChart3 size={22} />
              <h3>Plus analiz vitrini</h3>
              <p>Zayıf konu, başarı trendi ve tekrar önerileri Plus üyelere daha ayrıntılı gösterilir.</p>
            </div>
          </LockedFeature>
          <div className="kk-plus-badges premium-card rounded-[2rem] p-5">
            <div className="flex items-center gap-2">
              <Sparkles size={20} className="text-indigo-600" />
              <h2 className="text-xl font-black text-slate-950">Plus rozetleri</h2>
            </div>
            <div className="mt-4 grid gap-2">
              {PLUS_BADGES.map((badge) => (
                <div key={badge} className="rounded-2xl border border-indigo-100 bg-indigo-50/70 px-4 py-3 font-black text-indigo-800">
                  {badge}
                </div>
              ))}
            </div>
          </div>
        </aside>
      </div>

      <div className="mt-6 grid gap-3 md:grid-cols-3">
        {plusFaq.map(([question, answer]) => (
          <article key={question} className="premium-card rounded-[2rem] p-5">
            <h3 className="text-lg font-black text-slate-950">{question}</h3>
            <p className="mt-2 font-semibold leading-7 text-slate-600">{answer}</p>
          </article>
        ))}
      </div>
    </section>
  );
}

function PlusPricingCard({ title, price, detail, features, actionLabel, onAction, featured = false, active = false, disabled = false }) {
  return (
    <article className={`kk-plus-pricing-card ${featured ? "is-featured" : ""}`}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-sm font-black uppercase tracking-[0.12em] text-indigo-600">{title}</p>
          <h2>{price}</h2>
        </div>
        {active ? <span className="kk-plus-active-pill"><Check size={15} /> Aktif</span> : null}
      </div>
      <p>{detail}</p>
      <ul>
        {features.map((feature) => (
          <li key={feature}><Check size={17} /> {feature}</li>
        ))}
      </ul>
      <button type="button" onClick={onAction} disabled={disabled} className="kk-plus-plan-button">
        {actionLabel}
      </button>
    </article>
  );
}

function PlusComparisonTable({ rows, plan }) {
  return (
    <section className="kk-plus-comparison premium-card rounded-[2rem] p-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <p className="text-sm font-black uppercase tracking-[0.14em] text-indigo-600">Paket Karşılaştırması</p>
          <h2 className="text-2xl font-black text-slate-950">Ücretsiz ile Plus farkı</h2>
        </div>
        <span className="rounded-full bg-slate-100 px-4 py-2 text-sm font-black text-slate-700">
          Mevcut plan: {plan.label}
        </span>
      </div>
      <div className="mt-5 overflow-hidden rounded-[1.5rem] border border-slate-200 bg-white">
        {rows.map((row) => {
          const plusOpen = plan.canUse(row.key);
          return (
            <div key={row.key} className="kk-plus-comparison-row">
              <div>
                <strong>{row.label}</strong>
                <span>{plusOpen ? "Açık" : "Ücretsiz sınırda"}</span>
              </div>
              <p>{row.free}</p>
              <p className="is-plus"><Sparkles size={16} /> {row.plus}</p>
            </div>
          );
        })}
      </div>
    </section>
  );
}

export function TestsPage() {
  const game = useGame();
  const navigate = useNavigate();
  const [lesson, setLesson] = useState("Türkçe");
  const [topic, setTopic] = useState("all");
  const [count, setCount] = useState("10");
  const selectedSubject = subjects.find((subject) => subject.name === lesson) || subjects[0];
  const filteredTopics = selectedSubject ? topics.filter((item) => item.subjectId === selectedSubject.id) : topics;
  const selectedTopic = topic === "all" ? null : filteredTopics.find((item) => item.id === topic);
  const learningRoute = buildDailyLearningRoute(game.state);
  const weakTopic = buildWrongReviewPlan(game.state)[0];
  const weakTopicData = weakTopic ? topics.find((item) => item.id === weakTopic.topicId) : null;
  const weakTopicInSelectedLesson = weakTopicData && filteredTopics.some((item) => item.id === weakTopicData.id);
  const routeTopicInSelectedLesson = filteredTopics.some((item) => item.id === learningRoute.focusTopic.id);
  const recommendedTopic = selectedTopic || (weakTopicInSelectedLesson ? weakTopicData : routeTopicInSelectedLesson ? learningRoute.focusTopic : filteredTopics[0]) || topics[0];
  const recommendedSubject = subjects.find((subject) => subject.name === recommendedTopic.lesson || subject.id === recommendedTopic.subjectId) || selectedSubject;
  const baseSuccess = game.state.solvedQuestions ? Math.round((Number(game.state.correctAnswers || 0) / Number(game.state.solvedQuestions || 1)) * 100) : 72;
  const cards = [
    { title: "Hızlı Test", lesson: recommendedSubject.name, topic: recommendedTopic.name, quizId: recommendedTopic.id, detail: "Serini koru, 5 seçici yeni nesil soru çöz.", count: "5", minutes: 4, success: baseSuccess, xp: 40, tag: "Günlük", icon: Zap, tone: "blue" },
    { title: "Konu Güçlendirme", lesson: selectedSubject.name, topic: (selectedTopic || recommendedTopic).name, quizId: selectedTopic?.id || recommendedTopic.id, detail: "Seçtiğin kazanımdan zorlayıcı LGS pratiği.", count: "10", minutes: 9, success: Math.max(40, baseSuccess - 6), xp: 85, tag: "MEB tarzı", icon: Target, tone: "cyan" },
    { title: "Yanlış Avı", lesson: weakTopicData?.lesson || recommendedSubject.name, topic: weakTopic?.topic || recommendedTopic.name, quizId: weakTopic?.topicId || recommendedTopic.id, detail: "Yanlış yaptığın konuya benzer seçici sorular.", count: "10", minutes: 8, success: Math.max(35, Number(weakTopic?.success || baseSuccess) - 10), xp: 90, tag: "Akıllı tekrar", icon: BarChart3, tone: "green" },
    { title: "Boss Test", lesson: selectedSubject.name, topic: (selectedTopic || recommendedTopic).name, quizId: selectedTopic?.id || recommendedTopic.id, detail: "Seçilen konudan en zorlayıcı final testi.", count: "10", minutes: 12, success: Math.max(35, baseSuccess - 14), xp: 130, tag: "Seçici", icon: Trophy, tone: "purple" },
    { title: "20 Soruluk Deneme", lesson: "Karma", topic: "LGS kazanım kontrolü", quizId: "mixed", detail: "Karışık seçici kazanım kontrolü.", count: "20", minutes: 18, success: baseSuccess, xp: 160, tag: "Karma", icon: Award, tone: "orange" },
    { title: "LGS Modu", lesson: "Deneme", topic: "Süreli net analizi", quizId: "exam", detail: "Süreli deneme ve net analizi.", count: "20", minutes: 25, success: baseSuccess, xp: 200, tag: "Deneme", icon: Medal, tone: "indigo" },
  ];

  function goToQuiz(quizId, quizCount = count) {
    if (quizId === "exam") {
      navigate("/app/exam");
      return;
    }
    const quizLesson = quizId === "all" || quizId === "mixed" ? lesson : lessonNameForTopic(quizId, lesson);
    const params = new URLSearchParams({
      lesson: quizLesson,
      topic: quizId,
      count: quizCount,
    });
    navigate("/app/quiz/" + (quizId === "all" ? "mixed" : quizId) + "?" + params.toString());
  }

  return (
    <section className="page-enter kk-tests-page mx-auto max-w-[1240px] pb-8">
      <TestsHero
        subject={recommendedSubject}
        topic={recommendedTopic}
        weakTopic={weakTopic || { topic: learningRoute.focusTopic.name, count: 0, cta: learningRoute.reason }}
        onStart={() => goToQuiz(recommendedTopic.id, "10")}
        onExam={() => navigate("/app/exam")}
      />

      <div className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,1fr)_330px] xl:items-start">
        <main className="min-w-0 space-y-6">
          <TestFilterConsole
            lesson={lesson}
            topic={topic}
            count={count}
            filteredTopics={filteredTopics}
            onLesson={(value) => { setLesson(value); setTopic("all"); }}
            onTopic={setTopic}
            onCount={setCount}
            onStart={() => goToQuiz(topic)}
          />

          <section>
            <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className="text-sm font-black uppercase tracking-[0.14em] text-indigo-600">Test Merkezi</p>
                <h2 className="text-3xl font-black text-slate-900">Bugün çözebileceğin görevler</h2>
              </div>
              <span className="rounded-full bg-white/75 px-4 py-2 text-sm font-black text-slate-600 shadow-sm ring-1 ring-white/70">MEB tarzı özgün sorular</span>
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              {cards.map((card) => (
                <PremiumTestCard key={card.title} card={card} onStart={() => goToQuiz(card.quizId, card.count)} />
              ))}
            </div>
          </section>

          <TestRecommendationStrip
            weakTopic={weakTopic}
            recommendedTopic={recommendedTopic}
            onWrong={() => goToQuiz(weakTopic?.topicId || recommendedTopic.id, "10")}
            onNew={() => goToQuiz(recommendedTopic.id, "20")}
          />
        </main>

        <TestsSidePanel
          game={game}
          subject={selectedSubject}
          topic={selectedTopic || recommendedTopic}
          onQuick={() => goToQuiz(recommendedTopic.id, "5")}
          onBoss={() => goToQuiz(recommendedTopic.id, "10")}
        />
      </div>
    </section>
  );
}

function TestsHero({ subject, topic, weakTopic, onStart, onExam }) {
  const Icon = subject.icon;
  return (
    <div className="kk-tests-hero">
      <div className="relative z-10 grid gap-6 lg:grid-cols-[1fr_360px] lg:items-center">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full bg-white/18 px-4 py-2 text-sm font-black text-white shadow-sm ring-1 ring-white/20 backdrop-blur">
            <Flame size={17} /> Bugünün önerilen testi
          </div>
          <h1 className="mt-5 max-w-2xl text-4xl font-black leading-tight text-white md:text-5xl">Test çözmeyi görev merkezine çevirdik.</h1>
          <p className="mt-4 max-w-2xl text-lg font-semibold leading-8 text-white/78">
            KonuKazan, seviyene göre test önerir: kısa görev, yanlış avı, boss test ve LGS deneme tek merkezde.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <PrimaryButton onClick={onStart} className="bg-white text-indigo-700 hover:bg-white">Önerilen testi başlat</PrimaryButton>
            <GhostButton onClick={onExam} className="border-white/25 bg-white/14 text-white hover:bg-white/20">LGS moduna geç</GhostButton>
          </div>
        </div>
        <div className="kk-featured-test-card">
          <div className="flex items-center justify-between gap-3">
            <div className={"grid h-14 w-14 place-items-center rounded-2xl bg-gradient-to-br " + subject.color + " text-white shadow-xl shadow-indigo-500/20"}><Icon size={28} /></div>
            <span className="rounded-full bg-green-100 px-3 py-1 text-sm font-black text-green-700">AI önerili</span>
          </div>
          <h2 className="mt-5 text-2xl font-black text-slate-900">{weakTopic ? weakTopic.topic : topic.name}</h2>
          <p className="mt-2 font-semibold leading-7 text-slate-600">{weakTopic ? "Yanlışlarından çıkan en güçlü tekrar önerisi." : "Bugün için dengeli kazanım testi."}</p>
          <div className="mt-5 grid grid-cols-4 gap-2">
            {["10 soru", "9 dk", "Seçici", "+90 XP"].map((item) => <div key={item} className="rounded-2xl bg-slate-50 p-3 text-center text-sm font-black text-slate-700 ring-1 ring-slate-100">{item}</div>)}
          </div>
        </div>
      </div>
    </div>
  );
}

function TestFilterConsole({ lesson, topic, count, filteredTopics, onLesson, onTopic, onCount, onStart }) {
  return (
    <section className="kk-filter-console">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-sm font-black uppercase tracking-[0.14em] text-violet-600">Akıllı filtre</p>
          <h2 className="text-2xl font-black text-slate-900">Kendi testini oluştur</h2>
        </div>
        <PrimaryButton onClick={onStart}>Filtrelerle başlat</PrimaryButton>
      </div>
      <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        <PremiumSelect label="Ders" value={lesson} onChange={onLesson}>{subjects.map((subject) => <option key={subject.id} value={subject.name}>{subject.name}</option>)}</PremiumSelect>
        <PremiumSelect label="Konu" value={topic} onChange={onTopic}><option value="all">Tüm konular</option>{filteredTopics.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</PremiumSelect>
        <PremiumSelect label="Soru" value={count} onChange={onCount}>{["5", "10", "20", "40"].map((item) => <option key={item} value={item}>{item} soru</option>)}</PremiumSelect>
      </div>
    </section>
  );
}

function PremiumSelect({ label, value, onChange, children }) {
  return (
    <label className="kk-premium-select">
      <span>{label}</span>
      <select value={value} onChange={(event) => onChange(event.target.value)}>{children}</select>
    </label>
  );
}

function PremiumTestCard({ card, onStart }) {
  const Icon = card.icon;
  return (
    <button type="button" onClick={onStart} className={"kk-premium-test-card tone-" + card.tone}>
      <div className="flex items-start justify-between gap-3">
        <div className="kk-test-icon"><Icon size={25} /></div>
        <span className="kk-test-tag">{card.tag}</span>
      </div>
      <p className="mt-5 truncate text-sm font-black uppercase tracking-[0.12em] text-indigo-600">{card.lesson}</p>
      <h3 className="mt-1 line-clamp-1 text-2xl font-black text-slate-900">{card.topic}</h3>
      <p className="mt-1 text-base font-black text-slate-500">{card.title}</p>
      <p className="mt-2 min-h-12 font-semibold leading-6 text-slate-600">{card.detail}</p>
      <div className="mt-5 grid grid-cols-4 gap-2">
        <MiniMetric value="Seçici" />
        <MiniMetric value={card.count + " soru"} />
        <MiniMetric value={card.minutes + " dk"} />
        <MiniMetric value={"%" + card.success} />
      </div>
      <div className="mt-5 flex items-center justify-between gap-3">
        <span className="text-sm font-black text-slate-500">Yeni nesil · kazanım odaklı</span>
        <span className="kk-card-cta">Başla →</span>
      </div>
    </button>
  );
}

function MiniMetric({ value }) {
  return <div className="rounded-2xl bg-white/72 px-2 py-2 text-center text-xs font-black text-slate-700 shadow-sm ring-1 ring-white/70">{value}</div>;
}

function TestRecommendationStrip({ weakTopic, recommendedTopic, onWrong, onNew }) {
  return (
    <section className="grid gap-4 lg:grid-cols-2">
      <div className="kk-reco-card gradient">
        <div className="relative z-10">
          <BarChart3 size={28} />
          <h3 className="mt-4 text-2xl font-black">Yanlış tekrar alanı</h3>
          <p className="mt-2 font-semibold text-white/78">{weakTopic ? weakTopic.topic + " konusunda benzer sorular hazır." : "Yanlış yaptıkça burası kişisel tekrar planına dönüşür."}</p>
          <PrimaryButton onClick={onWrong} className="mt-5 bg-white text-indigo-700 hover:bg-white">Yanlış avını başlat</PrimaryButton>
        </div>
      </div>
      <div className="kk-reco-card light">
        <Gift className="text-amber-500" size={30} />
        <h3 className="mt-4 text-2xl font-black text-slate-900">Bonus XP testi</h3>
        <p className="mt-2 font-semibold leading-7 text-slate-600">{recommendedTopic.name} konusundan 20 soruluk görev. Bitirince günlük hedefe güçlü katkı verir.</p>
        <PrimaryButton onClick={onNew} className="mt-5">Bonus testi başlat</PrimaryButton>
      </div>
    </section>
  );
}

function TestsSidePanel({ game, subject, topic, onQuick, onBoss }) {
  const Icon = subject.icon;
  return (
    <aside className="kk-tests-side-panel">
      <div className={"rounded-[1.7rem] bg-gradient-to-br " + subject.color + " p-5 text-white shadow-xl shadow-indigo-500/20"}>
        <div className="flex items-center gap-3">
          <div className="grid h-12 w-12 place-items-center rounded-2xl bg-white/20"><Icon size={26} /></div>
          <div>
            <p className="text-sm font-black text-white/72">Odak ders</p>
            <h2 className="text-2xl font-black">{subject.name}</h2>
          </div>
        </div>
        <p className="mt-4 text-sm font-bold leading-6 text-white/78">Sıradaki öneri: {topic.name}</p>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <PathStatCard label="Çözülen" value={game.state.solvedQuestions || 0} />
        <PathStatCard label="Doğruluk" value={(game.state.solvedQuestions ? Math.round((game.state.correctAnswers / game.state.solvedQuestions) * 100) : 100) + "%"} />
        <PathStatCard label="Hedef" value={topic.name} />
        <PathStatCard label="Soru modu" value="Seçici" />
      </div>
      <div className="kk-ai-map-card">
        <div className="flex items-center gap-2 font-black text-slate-900"><Bot size={20} className="text-violet-600" /> AI test önerisi</div>
        <p className="mt-2 text-sm font-semibold leading-6 text-slate-600">Testler artık otomatik olarak seçici LGS sorularından kurulur. Önce 5 soruluk hızlı testle başla, sonra boss teste geç.</p>
        <div className="mt-4 grid gap-2">
          <PrimaryButton onClick={onQuick} className="w-full">Hızlı test</PrimaryButton>
          <GhostButton onClick={onBoss} className="w-full">Boss test</GhostButton>
        </div>
      </div>
      <div className="kk-map-tip-card">
        <Trophy size={22} className="text-amber-500" />
        <p className="font-black text-slate-900">Serini bozma</p>
        <p className="text-sm font-semibold leading-6 text-slate-500">Bugün bir test çözmek günlük hedefi ve lig temposunu korur.</p>
      </div>
    </aside>
  );
}
export function VideosPage() {
  const game = useGame();
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const deferredQuery = useDeferredValue(query);
  const [subject, setSubject] = useState("all");
  const [topic, setTopic] = useState("all");
  const [channel, setChannel] = useState("all");
  const [difficultyFilter, setDifficultyFilter] = useState("all");
  const [watchFilter, setWatchFilter] = useState("all");
  const [activeVideo, setActiveVideo] = useState(null);
  const [watchedVideo, setWatchedVideo] = useState(null);
  const [watchedIds, setWatchedIds] = useState(() => new Set());
  const [rawVideos, setRawVideos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [visibleWindow, setVisibleWindow] = useState({ key: "", count: 36 });
  const weakTopic = buildWrongReviewPlan(game.state)[0];
  const videos = useMemo(() => rawVideos.map(normalizeVideoMeta), [rawVideos]);
  const aiVideo = videos.find((video) => weakTopic && video.topicId === weakTopic.topicId) || videos.find((video) => video.recommended) || videos[0];
  const lgsSubjects = useMemo(() => [
    { id: "all", label: "Tüm Videolar", value: "all" },
    { id: "turkce", label: "Türkçe", value: "Türkçe" },
    { id: "matematik", label: "Matematik", value: "Matematik" },
    { id: "fen", label: "Fen Bilimleri", value: "Fen Bilimleri" },
    { id: "inkilap", label: "T.C. İnkılap", value: "İnkılap Tarihi" },
    { id: "ingilizce", label: "İngilizce", value: "İngilizce" },
    { id: "din", label: "Din Kültürü", value: "Din Kültürü" },
  ], []);
  const channelOptions = useMemo(() => Array.from(new Set(videos.map((video) => video.channelName || video.channel).filter(Boolean))).sort((a, b) => a.localeCompare(b, "tr")), [videos]);
  const difficultyOptions = useMemo(() => Array.from(new Set(videos.map((video) => video.difficulty).filter(Boolean))).sort((a, b) => a.localeCompare(b, "tr")), [videos]);
  const topicOptions = useMemo(() => {
    if (subject === "all") return [];
    return Array.from(new Set(videos.filter((video) => video.subject === subject).map((video) => video.topic).filter(Boolean))).sort((a, b) => a.localeCompare(b, "tr"));
  }, [subject, videos]);
  const filterKey = useMemo(() => [deferredQuery, subject, topic, channel, difficultyFilter, watchFilter].join("|"), [deferredQuery, subject, topic, channel, difficultyFilter, watchFilter]);

  useEffect(() => {
    let active = true;
    import("../data/videos")
      .then((module) => {
        if (active) setRawVideos(module.lessonVideos || []);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const filtered = useMemo(() => videos.filter((video) => {
    const isWatched = watchedIds.has(video.id) || watchedIds.has(video.youtubeId) || video.watchedProgress >= 100;
    const text = [video.title, video.channelName, video.channel, video.subject, video.topic, video.grade, video.type, ...(video.tags || [])].join(" ").toLocaleLowerCase("tr");
    const q = deferredQuery.trim().toLocaleLowerCase("tr");
    return (!q || text.includes(q)) &&
      (subject === "all" || video.subject === subject) &&
      (topic === "all" || video.topic === topic) &&
      (channel === "all" || video.channelName === channel || video.channel === channel) &&
      (difficultyFilter === "all" || video.difficulty === difficultyFilter) &&
      (watchFilter === "all" || (watchFilter === "watched" ? isWatched : !isWatched));
  }), [videos, watchedIds, deferredQuery, subject, topic, channel, difficultyFilter, watchFilter]);
  const visibleCount = visibleWindow.key === filterKey ? visibleWindow.count : 36;
  const visibleVideos = useMemo(() => filtered.slice(0, visibleCount), [filtered, visibleCount]);

  function chooseSubject(nextSubject) {
    setSubject(nextSubject);
    setTopic("all");
  }

  function openVideo(video) {
    if (!video) return;
    setActiveVideo(video);
    recordWatchedVideo(game.state, video).catch(() => {});
  }

  function completeVideo(video) {
    game.award(8, 2);
    setWatchedIds((current) => new Set([...current, video.id, video.youtubeId].filter(Boolean)));
    setWatchedVideo(video);
    setActiveVideo(null);
    navigate("/app/quiz/" + video.topicId + "?count=5&difficulty=all");
  }

  return (
    <section className="page-enter kk-videos-page mx-auto max-w-[1240px] pb-8">
      {aiVideo ? <VideoHero video={aiVideo} weakTopic={weakTopic} onPlay={() => openVideo(aiVideo)} /> : <VideoSkeletonCard />}
      <div className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,1fr)_320px] xl:items-start">
        <main className="min-w-0 space-y-6">
          <VideoSearchPanel
            query={query}
            onQuery={setQuery}
            subject={subject}
            onSubject={chooseSubject}
            subjects={lgsSubjects}
            topic={topic}
            onTopic={setTopic}
            topics={topicOptions}
            channel={channel}
            onChannel={setChannel}
            channels={channelOptions}
            difficulty={difficultyFilter}
            onDifficulty={setDifficultyFilter}
            difficulties={difficultyOptions}
            watchFilter={watchFilter}
            onWatchFilter={setWatchFilter}
          />
          {watchedVideo ? (
            <section className="kk-video-watch-next">
              <div>
                <p className="text-sm font-black text-indigo-600">İzleme kaydedildi</p>
                <h2>Bu konudan mini test çöz</h2>
                <p>{watchedVideo.topic} videosundan sonra 5 soruluk hızlı kontrol önerilir.</p>
              </div>
              <PrimaryButton onClick={() => navigate(`/app/quiz/${watchedVideo.topicId}?count=5&difficulty=all`)}>Mini Teste Başla</PrimaryButton>
            </section>
          ) : null}
          <section>
            <div className="kk-video-list-heading mb-4 flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className="text-sm font-black uppercase tracking-[0.14em] text-indigo-600">Video akışı</p>
                <h2 className="text-3xl font-black text-slate-900">Ders anlatım videoları</h2>
              </div>
              <span className="kk-video-count-badge rounded-full bg-white/75 px-4 py-2 text-sm font-black text-slate-600 shadow-sm ring-1 ring-white/70">{filtered.length} video bulundu</span>
            </div>
            <div className="kk-video-grid grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {loading ? Array.from({ length: 6 }).map((_, index) => <VideoSkeletonCard key={index} />) : visibleVideos.map((video) => (
                <VideoCard
                  key={video.id}
                  video={video}
                  watched={watchedIds.has(video.id) || watchedIds.has(video.youtubeId) || video.watchedProgress >= 100}
                  onPlay={() => openVideo(video)}
                  onQuiz={() => navigate(`/app/quiz/${video.topicId}?count=5&difficulty=all`)}
                />
              ))}
            </div>
            {!loading && filtered.length > visibleVideos.length ? (
              <div className="mt-5 flex justify-center">
                <button type="button" className="button-pop rounded-2xl border border-stone-300 bg-white/80 px-5 py-3 font-black text-slate-900 shadow-sm" onClick={() => setVisibleWindow({ key: filterKey, count: visibleCount + 36 })}>
                  Daha fazla video göster
                </button>
              </div>
            ) : null}
            {!loading && !filtered.length ? (
              <div className="kk-video-empty">
                <Search size={34} />
                <h3>Bu filtreye uygun video bulunamadı.</h3>
                <p>Ders, konu veya arama filtresini değiştirerek tekrar dene.</p>
              </div>
            ) : null}
          </section>
        </main>
        {aiVideo ? <VideoSidePanel video={aiVideo} weakTopic={weakTopic} onPlay={() => openVideo(aiVideo)} /> : null}
      </div>
      {activeVideo ? <VideoModal video={activeVideo} onClose={() => setActiveVideo(null)} onComplete={() => completeVideo(activeVideo)} /> : null}
    </section>
  );
}

function VideoHero({ video, weakTopic, onPlay }) {
  return (
    <div className="kk-videos-hero">
      <div className="relative z-10 grid gap-5 lg:grid-cols-[minmax(0,1fr)_330px] lg:items-center">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full bg-white/18 px-4 py-2 text-sm font-black text-white shadow-sm ring-1 ring-white/20 backdrop-blur">
            <Play size={17} fill="currentColor" /> Ders Video Merkezi
          </div>
          <h1 className="mt-4 max-w-2xl text-4xl font-black leading-tight text-white drop-shadow-sm md:text-5xl">Video Dersler</h1>
          <p className="mt-3 max-w-2xl text-base font-bold leading-7 text-indigo-50 md:text-lg">
            LGS konularını video anlatımlarla tekrar et, ardından mini test çöz.
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            <PrimaryButton onClick={onPlay} className="kk-video-hero-primary bg-white text-indigo-700 hover:bg-white">Videoya Başla</PrimaryButton>
            <GhostButton onClick={() => document.getElementById("video-search")?.focus()} className="border-white/25 bg-white/14 text-white hover:bg-white/20">Video ara</GhostButton>
          </div>
        </div>
        <FeaturedVideoCard video={video} weakTopic={weakTopic} onPlay={onPlay} />
      </div>
    </div>
  );
}

function FeaturedVideoCard({ video, weakTopic, onPlay }) {
  return (
    <button type="button" onClick={onPlay} className="kk-featured-video-card">
      <div className="kk-video-thumb">
        <VideoThumbnail video={video} />
        <span>{video.durationMin} dk</span>
        <div className="kk-play-orb"><Play size={20} fill="currentColor" /></div>
      </div>
      <p className="mt-4 text-sm font-black text-indigo-600">Derslit öneriyor</p>
      <h2 className="mt-1 line-clamp-2 text-xl font-black leading-6 text-slate-900">{video.title}</h2>
      <p className="mt-2 font-semibold leading-7 text-slate-600">{weakTopic ? weakTopic.topic + " konusunda zorlandığın için bu video önerildi." : video.description}</p>
    </button>
  );
}

function VideoSearchPanel({ query, onQuery, subject, onSubject, subjects: subjectFilters, topic, onTopic, topics: topicOptions, channel, onChannel, channels, difficulty, onDifficulty, difficulties, watchFilter, onWatchFilter }) {
  return (
    <section className="kk-video-search-panel">
      <div className="kk-video-filter-row" aria-label="Ders filtreleri">
        {subjectFilters.map((item) => (
          <button key={item.id} type="button" onClick={() => onSubject(item.value)} className={`kk-video-filter-chip ${subject === item.value ? "is-active" : ""}`}>
            {item.label}
          </button>
        ))}
      </div>
      {topicOptions.length ? (
        <div className="kk-video-topic-row" aria-label="Konu filtreleri">
          <button type="button" onClick={() => onTopic("all")} className={`kk-video-topic-chip ${topic === "all" ? "is-active" : ""}`}>Tüm konular</button>
          {topicOptions.map((item) => (
            <button key={item} type="button" onClick={() => onTopic(item)} className={`kk-video-topic-chip ${topic === item ? "is-active" : ""}`}>
              {item}
            </button>
          ))}
        </div>
      ) : null}
      <div className="kk-video-searchbar">
        <Search size={22} className="text-indigo-600" />
        <input id="video-search" value={query} onChange={(event) => onQuery(event.target.value)} placeholder="Video, konu veya ders ara..." />
        <button type="button" onClick={() => document.getElementById("video-search")?.focus()}>Ara</button>
      </div>
      <div className="kk-video-select-grid">
        <label>
          <span>Kanal</span>
          <select value={channel} onChange={(event) => onChannel(event.target.value)}>
            <option value="all">Tüm kanallar</option>
            {channels.map((item) => <option key={item} value={item}>{item}</option>)}
          </select>
        </label>
        <label>
          <span>Zorluk</span>
          <select value={difficulty} onChange={(event) => onDifficulty(event.target.value)}>
            <option value="all">Tüm zorluklar</option>
            {difficulties.map((item) => <option key={item} value={item}>{item}</option>)}
          </select>
        </label>
        <label>
          <span>Durum</span>
          <select value={watchFilter} onChange={(event) => onWatchFilter(event.target.value)}>
            <option value="all">Tüm videolar</option>
            <option value="unwatched">İzlenmeyenler</option>
            <option value="watched">İzlediklerim</option>
          </select>
        </label>
      </div>
    </section>
  );
}

const VideoCard = memo(function VideoCard({ video, watched, onPlay, onQuiz }) {
  const channelInitial = String(video.channelName || video.channel || video.subject || "K").trim().charAt(0).toLocaleUpperCase("tr-TR");
  return (
    <article className="kk-video-card">
      <div className="kk-video-thumb">
        <VideoThumbnail video={video} />
        <span>{video.durationMin} dk</span>
        <div className="kk-play-orb small"><Play size={15} fill="currentColor" /></div>
      </div>
      <div className="mt-4 flex items-start gap-3">
        <div className="kk-video-channel-mark">{channelInitial}<Play size={13} fill="currentColor" /></div>
        <div className="min-w-0 text-left">
          <h3 className="line-clamp-2 text-base font-extrabold leading-6 text-slate-900">{video.title}</h3>
          <p className="mt-1 truncate text-sm font-bold text-slate-500">{video.channelName || video.channel}</p>
        </div>
      </div>
      <div className="mt-4 grid gap-2 text-sm font-black text-slate-600">
        <p className="truncate">Ders: {video.subject}</p>
        <p className="truncate">Konu: {video.topic}</p>
        <p className="truncate">Zorluk: {video.difficulty}</p>
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        {[watched ? "İzlendi" : "İzlenmedi", video.topic, video.type, video.duration || `${video.durationMin} dk`].map((item) => <span key={item} className="kk-video-badge">{item}</span>)}
      </div>
      <div className="kk-video-next-test">Bu videodan sonra: {video.topic} mini testi</div>
      <div className="mt-4 grid gap-2 sm:grid-cols-2">
        <button type="button" onClick={onPlay} className="kk-video-action primary"><Play size={16} fill="currentColor" /> Devam et</button>
        <button type="button" onClick={onQuiz} className="kk-video-action">Mini Teste Başla</button>
      </div>
    </article>
  );
});

function VideoSkeletonCard() {
  return (
    <article className="kk-video-card kk-video-skeleton" aria-label="Video yükleniyor">
      <div className="kk-video-skeleton-box aspect-video" />
      <div className="mt-4 space-y-3">
        <div className="kk-video-skeleton-line w-4/5" />
        <div className="kk-video-skeleton-line w-2/3" />
        <div className="kk-video-skeleton-line w-full" />
      </div>
    </article>
  );
}

const VideoThumbnail = memo(function VideoThumbnail({ video }) {
  const [broken, setBroken] = useState(false);
  if (broken || !video.thumbnailUrl) {
    return (
      <div className="grid h-full w-full place-items-center bg-gradient-to-br from-slate-950 via-indigo-700 to-violet-500 text-white">
        <Play size={34} fill="currentColor" />
      </div>
    );
  }
  return <img src={video.thumbnailUrl} alt={video.title} loading="lazy" decoding="async" onError={() => setBroken(true)} />;
});

function VideoSidePanel({ video, weakTopic, onPlay }) {
  return (
    <aside className="kk-video-side-panel">
      <div className="kk-video-recommendation-card rounded-[1.7rem] bg-gradient-to-br from-indigo-600 via-violet-500 to-violet-600 p-5 text-white shadow-xl shadow-indigo-500/20">
        <div className="flex items-center gap-3">
          <div className="grid h-12 w-12 place-items-center rounded-2xl bg-white/20"><Bot size={25} /></div>
          <div>
            <p className="text-sm font-black text-white/72">Derslit önerisi</p>
            <h2 className="text-xl font-black">Video + mini test</h2>
          </div>
        </div>
        <p className="mt-4 text-sm font-bold leading-6 text-white/78">{weakTopic ? weakTopic.topic + " testinde zorlandın. Önce bu videoyu izle, sonra 5 soruluk mini test çöz." : "Bugünkü hedef için kısa bir konu videosu yeterli."}</p>
        <PrimaryButton onClick={onPlay} className="mt-4 w-full bg-white text-indigo-700 hover:bg-white">Videoya Başla</PrimaryButton>
      </div>
      <PathStatCard label="Kanal" value={video.channelName || video.channel} />
      <PathStatCard label="Süre" value={video.durationMin + " dk"} />
      <div className="kk-map-tip-card">
        <BookOpen size={22} className="text-violet-600" />
        <p className="font-black text-slate-900">Kaynak bilgisi</p>
        <p className="text-sm font-semibold leading-6 text-slate-500">Videolar ilgili YouTube kanalına aittir. KonuKazan sadece embed ve öneri akışı sunar.</p>
      </div>
    </aside>
  );
}

function VideoModal({ video, onClose, onComplete }) {
  return (
    <Modal title={video.title} cancelText="Kapat" confirmText="Tamamladım ve mini test çöz" onCancel={onClose} onConfirm={onComplete}>
      <div className="space-y-4">
        <div className="kk-video-embed">
          <iframe title={video.title} src={video.embedUrl} allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowFullScreen />
        </div>
        <div>
          <p className="font-black text-slate-900">{video.channel} · {video.subject} · {video.topic}</p>
          <p className="mt-2 font-semibold leading-7 text-slate-600">{video.description}</p>
          <div className="mt-3 flex flex-wrap gap-2">{video.tags.map((tag) => <span key={tag} className="kk-video-badge">{tag}</span>)}</div>
          <a href={video.youtubeUrl} target="_blank" rel="noreferrer" className="mt-4 inline-flex font-black text-indigo-700">YouTube’da aç →</a>
        </div>
      </div>
    </Modal>
  );
}

export function WrongsPage() {
  const game = useGame();
  const navigate = useNavigate();
  const [lesson, setLesson] = useState("all");
  const [difficulty, setDifficulty] = useState("all");
  const [onlyOpen, setOnlyOpen] = useState(false);
  const [ai, setAi] = useState(null);
  const visible = game.state.wrongs.filter((wrong) =>
    (!wrong.grade || wrong.grade === game.state.grade) &&
    (lesson === "all" || wrong.lesson === lesson) &&
    (difficulty === "all" || wrong.difficulty === difficulty) &&
    (!onlyOpen || !wrong.fixed)
  );
  const grouped = visible.reduce((groups, wrong) => {
    const key = `${wrong.lesson} · ${wrong.topic}`;
    return { ...groups, [key]: [...(groups[key] || []), wrong] };
  }, {});
  const weakPlan = buildWrongReviewPlan({ ...game.state, wrongs: visible });
  const primaryPlan = visible.length ? weakPlan[0] : null;
  const planDays = primaryPlan ? [
    { label: "1. gün", title: primaryPlan.topic, detail: "Kısa konu tekrarı + yanlış şık analizi" },
    { label: "2. gün", title: primaryPlan.topic, detail: "Aynı kazanımdan 5 benzer soru" },
    { label: "3. gün", title: primaryPlan.topic, detail: "Mini final + Derslit açıklaması" },
  ] : [];
  return (
    <section className="page-enter">
      <PageTitle title="Yanlışlarım" subtitle={visible.length ? "Yanlışlar burada güçlenme fırsatına dönüşür." : "Henüz yanlışın yok. Harika gidiyorsun!"} />
      <div className="premium-card grid gap-3 rounded-[2rem] p-4 md:grid-cols-3">
        <select value={lesson} onChange={(event) => setLesson(event.target.value)} className="rounded-2xl border border-white/70 bg-white/75 p-4 font-black outline-indigo-400">
          {["all", ...subjects.map((subject) => subject.name)].map((item) => <option key={item} value={item}>{item === "all" ? "Tüm dersler" : item}</option>)}
        </select>
        <select value={difficulty} onChange={(event) => setDifficulty(event.target.value)} className="rounded-2xl border border-white/70 bg-white/75 p-4 font-black outline-indigo-400">
          {["all", "Kolay", "Orta", "Zor"].map((item) => <option key={item} value={item}>{item === "all" ? "Tüm zorluklar" : item}</option>)}
        </select>
        <label className="flex items-center gap-3 rounded-2xl border border-white/70 bg-white/75 p-4 font-black"><input checked={onlyOpen} onChange={(event) => setOnlyOpen(event.target.checked)} type="checkbox" className="h-5 w-5 accent-indigo-600" /> Sadece çözülmemişler</label>
      </div>
      {primaryPlan ? (
        <div className="mt-6 hero-shine overflow-hidden rounded-[2rem] bg-gradient-to-br from-indigo-600 via-violet-500 to-violet-600 p-5 text-white shadow-xl shadow-indigo-500/20">
          <div className="relative z-10 grid gap-5 lg:grid-cols-[1fr_300px] lg:items-center">
            <div>
              <p className="font-black text-indigo-100">Yanlışını çöpe atmıyoruz</p>
              <h2 className="mt-1 text-3xl font-black">Sana özel 3 günlük tekrar planı</h2>
              <p className="mt-2 font-semibold text-white/80">
                En çok zorlandığın konu {primaryPlan.topic}. Bugün kısa anlatım, yarın benzer soru, üçüncü gün mini final.
              </p>
            </div>
            <PrimaryButton onClick={() => navigate(`/app/quiz/${primaryPlan.topicId}?difficulty=${primaryPlan.difficulty}&count=10`)} className="bg-white text-indigo-700 hover:bg-white">
              Plana başla
            </PrimaryButton>
          </div>
          <div className="relative z-10 mt-5 grid gap-3 md:grid-cols-3">
            {planDays.map((item) => (
              <div key={item.label} className="rounded-3xl bg-white/16 p-4 backdrop-blur">
                <p className="text-sm font-black text-indigo-100">{item.label}</p>
                <h3 className="mt-1 text-xl font-black">{item.title}</h3>
                <p className="mt-1 text-sm font-bold text-white/75">{item.detail}</p>
              </div>
            ))}
          </div>
        </div>
      ) : null}
      <div className="mt-6 space-y-5">
        {Object.entries(grouped).map(([groupName, wrongs]) => (
          <section key={groupName} className="level-map-panel rounded-[2rem] p-4">
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
              <div>
                <h2 className="text-2xl font-black">{groupName}</h2>
                <p className="font-bold text-slate-500">{wrongs.length} yanlış · konuya özel tekrar modu</p>
              </div>
              <PrimaryButton onClick={() => navigate(`/app/quiz/${wrongs[0].topicId}?difficulty=${wrongs[0].difficulty}&count=5`)}>Benzer soru çöz</PrimaryButton>
            </div>
            <div className="mt-4 space-y-4">
              {wrongs.map((wrong) => (
                <div key={wrong.id} className={`interactive-card premium-card rounded-[2rem] p-5 ${wrong.fixed ? "opacity-70" : ""}`}>
                  <div className="flex items-start justify-between gap-3">
                    <p className="font-black">{wrong.question}</p>
                    {wrong.fixed ? <span className="status-pill bg-green-100 text-sm text-green-700">düzeltildi</span> : null}
                  </div>
                  <div className="mt-4 grid gap-3 md:grid-cols-2">
                    <div className="rounded-2xl border border-rose-100 bg-rose-50 p-4 font-bold text-rose-700 shadow-inner">Benim cevabım: {wrong.yourAnswer}</div>
                    <div className="rounded-2xl border border-green-100 bg-green-50 p-4 font-bold text-green-700 shadow-inner">Doğru cevap: {wrong.correctAnswer}</div>
                  </div>
                  <p className="mt-4 font-semibold text-slate-600">{wrong.explanation}</p>
                  <p className="mt-2 inline-flex rounded-full bg-slate-100 px-3 py-1 text-sm font-black text-slate-500">{wrong.topic} · {wrong.difficulty}</p>
                  <div className="mt-4 flex flex-col gap-3 sm:flex-row">
                    <PrimaryButton onClick={() => navigate(`/app/quiz/${wrong.topicId}?difficulty=${wrong.difficulty}&count=5&mode=weakness&reviewWrong=${wrong.id}`)}>Tekrar çöz</PrimaryButton>
                    <GhostButton onClick={() => navigate(`/app/quiz/${wrong.topicId}?difficulty=${wrong.difficulty}&count=5&mode=weakness`)}>Benzer soru çöz</GhostButton>
                    <GhostButton onClick={() => setAi(wrong)}>Derslit açıkla</GhostButton>
                  </div>
                </div>
              ))}
            </div>
          </section>
        ))}
      </div>
      {ai ? (
        <Modal
          title="Derslit açıklıyor"
          cancelText="Kapat"
          confirmText="Benzer soru çöz"
          onCancel={() => setAi(null)}
          onConfirm={() => {
            const target = ai;
            setAi(null);
            navigate(`/app/quiz/${target.topicId}?difficulty=${target.difficulty}&count=5&mode=weakness&reviewWrong=${target.id}`);
          }}
        >
          <div className="space-y-3">
            <p><strong>Neden yanlış oldu?</strong> Sen "{ai.yourAnswer}" seçtin; doğru cevap "{ai.correctAnswer}".</p>
            <p>{ai.explanation}</p>
            {ai.learningOutcome ? <p><strong>Kazanım:</strong> {ai.learningOutcome}</p> : null}
            {ai.wrongOptionAnalysis?.[ai.yourAnswer] ? <p><strong>Yanlış şık analizi:</strong> {ai.wrongOptionAnalysis[ai.yourAnswer]}</p> : null}
            {ai.examTip ? <p><strong>Sınav ipucu:</strong> {ai.examTip}</p> : null}
            <p><strong>8. sınıf ipucu:</strong> Önce soru kökünü oku, sonra seçenekleri tek tek ele. Doğru cevabı bulduğunda diğer seçeneklerin neden elendiğini de kendine söyle.</p>
          </div>
        </Modal>
      ) : null}
    </section>
  );
}

const initialCoachMessage = {
  from: "ai",
  title: "Bugün nereden başlayalım?",
  sections: [
    { label: "Hazır durum", body: "Takıldığın konuyu anlatabilir, son yanlışını analiz edebilir veya seviyene göre mini soru sorabilirim." },
  ],
};

export function CoachPage() {
  const game = useGame();
  const navigate = useNavigate();
  const [messages, setMessages] = useState([initialCoachMessage]);
  const [input, setInput] = useState("");
  const [typing, setTyping] = useState(false);
  const [inputNotice, setInputNotice] = useState("");
  const chatRef = useRef(null);
  const messagesEndRef = useRef(null);
  const coachContext = buildCoachContext(game.state);
  const weakPlan = buildWrongReviewPlan(game.state);
  const lastWrong = (game.state.wrongs || []).find((wrong) => !wrong.fixed);
  const focus = coachContext.focus;
  const focusTopic = lastWrong?.topicId ? getTopic(lastWrong.topicId) : focus.topic;
  const focusSubject = subjectOf(focusTopic);
  const focusTopicId = focusTopic.id;
  const focusTopicName = focusTopic.name;
  const focusSubjectName = focusSubject.name;
  const topicContent = getCourseReviewTopicContent(focusTopic) || topicContents[focusTopic.id] || Object.values(topicContents).find((item) => item.topic === focusTopic.name);
  const questionsForTopic = allQuestions.filter((question) => question.topicId === focusTopicId || question.topic === focusTopicName);
  const topicQuestions = questionsForTopic.length ? questionsForTopic : allQuestions.filter((question) => question.lesson === focusSubjectName).slice(0, 12);
  const mastery = game.state.topicMastery?.[`${game.state.grade}:${focusTopic.id}`]?.mastery ?? topicProgress(game.state, focusTopic.id);
  const recommendedQuestion = topicQuestions.find((question) => ["LGS", "lgs", "Zor", "hard"].includes(question.difficulty)) || topicQuestions[0];
  const openWrongs = (game.state.wrongs || []).filter((wrong) => !wrong.fixed);
  const inputValidation = validateDerslitInput(input);
  const inputStats = getDerslitInputStats(input);
  const counterText = formatDerslitCounter(inputStats);
  const quick = getDerslitSuggestions({ lesson: focusSubjectName, topic: focusTopicName, page: "Derslit" }).slice(0, 8);
  const actionCards = [
    { title: "Konuyu anlat", detail: "Kısa tanım, örnek ve LGS ipucuyla açıklarım.", icon: BookOpen, prompt: `${focusTopic.name} konusunu anlat` },
    { title: "Yanlışımı açıkla", detail: "Son hatanı kazanım bazlı adım adım incelerim.", icon: BarChart3, prompt: "Yanlışımı açıkla" },
    { title: "Bana soru sor", detail: "Seviyene göre mini kontrol sorusu başlatırım.", icon: Target, prompt: `${focusTopic.name} bana soru sor` },
    { title: "3 günlük plan yap", detail: "Eksiklerine göre uygulanabilir çalışma planı çıkarırım.", icon: ClipboardList, prompt: "3 günlük plan yap" },
    { title: "LGS tarzı zor soru sor", detail: "Yeni nesil mantıkla zorlayıcı soru seçerim.", icon: Zap, prompt: `${focusTopic.name} LGS tarzı zor soru sor` },
    { title: "Daha basit anlat", detail: "Konuyu günlük örneklerle sadeleştiririm.", icon: Lightbulb, prompt: `${focusTopic.name} daha basit anlat` },
  ];

  useEffect(() => {
    if (messages.length > 1 || typing) {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
    }
  }, [messages.length, typing]);

  function normalizeText(value) {
    return String(value || "").toLocaleLowerCase("tr");
  }

  function resolveTopicFromText(text) {
    const lower = normalizeText(text);
    return topics.find((topic) => lower.includes(normalizeText(topic.name))) || focusTopic;
  }

  function topicFromAnalysis(analysis, text) {
    if (analysis.topic) {
      const matched = topics.find((topic) => normalizeText(topic.name) === normalizeText(analysis.topic));
      if (matched) return matched;
    }
    return resolveTopicFromText(text);
  }

  function topicData(topic) {
    return getCourseReviewTopicContent(topic) || topicContents[topic.id] || Object.values(topicContents).find((item) => item.topic === topic.name) || topicContent;
  }

  function sectionsForTopic(topic, mode) {
    const content = topicData(topic);
    const example = content?.examples?.[0];
    const quickQuestion = content?.quickCheckQuestions?.[0];
    if (mode === "simple") {
      return [
        { label: "Çok kısa anlatım", body: content?.definition || `${topic.name} konusunu önce temel kural, sonra örnek ve mini soru ile çalışmalısın.` },
        { label: "Günlük örnek", body: example ? `${example.caseText} ${example.explanation}` : "Önce verilen bilgiyi işaretle, sonra kuralı uygula." },
        { label: "Kontrol", body: quickQuestion?.question || "Bu konunun temel kuralını kendi cümlenle söyleyebilir misin?" },
      ];
    }
    if (mode === "summary") {
      return [
        { label: "Mini özet", body: content?.miniSummary || `${topic.name} için tanımı bil, örnek üzerinde uygula, sonra benzer soruyla kontrol et.` },
        { label: "LGS ipucu", body: content?.lgsTips?.[0] || "LGS sorusunda önce soru kökünün ne istediğini netleştir, sonra seçenekleri kanıtla ele." },
      ];
    }
    return [
      { label: "Kısa tanım", body: content?.definition || `${topic.name}, seçilen kazanımı gerçek soru üzerinde uygulama becerisidir.` },
      { label: "Nasıl çalışılır?", body: (content?.stepByStepMethod || content?.keyRules || []).slice(0, 3).join(" ") || "Önce kuralı belirle, sonra verilen bilgide kanıt ara, en son seçenekleri ele." },
      { label: "Örnek", body: example ? `${example.caseText} ${example.explanation}` : "Bir örnek üzerinde doğru cevabı değil, neden doğru olduğunu da açıklamalısın." },
      { label: "LGS ipucu", body: content?.lgsTips?.[0] || "Doğru seçenek kadar çeldiricilerin neden yanlış olduğunu da kontrol et." },
      { label: "Mini soru", body: quickQuestion?.question || "Bu konuda en çok hangi kuralı karıştırıyorsun?" },
    ];
  }

  function questionSections(topic, hard = false) {
    const candidates = allQuestions.filter((question) => question.topicId === topic.id || question.topic === topic.name);
    const picked = (hard ? candidates.find((question) => ["LGS", "lgs", "Zor", "hard"].includes(question.difficulty)) : candidates[0]) || recommendedQuestion;
    if (!picked) return [{ label: "Mini soru", body: `${topic.name} için önce kısa anlatımı açalım; sonra mini test başlatabilirim.` }];
    const options = Array.isArray(picked.options)
      ? picked.options.map((option, index) => `${String.fromCharCode(65 + index)}) ${option}`).join("\n")
      : Object.entries(picked.options || {}).map(([key, value]) => `${key}) ${value}`).join("\n");
    return [
      { label: hard ? "LGS tarzı soru" : "Mini soru", body: picked.questionText },
      { label: "Seçenekler", body: options },
      { label: "Nasıl ilerle?", body: "Cevabı hemen söylememi istemiyorsan önce kendi seçeneğini yaz. Ben önce ipucu verip sonra çözümü açarım." },
    ];
  }

  function wrongSections() {
    if (!lastWrong) {
      return [
        { label: "Açık yanlış yok", body: "Şu an çözülmemiş yanlış görünmüyor. İstersen zayıf konundan mini soru sorayım." },
        { label: "Öneri", body: `${focusTopic.name} konusundan 5 soruluk hızlı test çözerek yeni analiz oluşturabiliriz.` },
      ];
    }
    return [
      { label: "Hata noktası", body: `${lastWrong.lesson || focusSubject.name} dersinde ${lastWrong.topic || focusTopic.name} konusunda hata yaptın.` },
      { label: "Senin cevabın", body: `"${lastWrong.yourAnswer}" seçtin. Doğru cevap: "${lastWrong.correctAnswer}".` },
      { label: "Neden?", body: lastWrong.explanation || "Bu hata genelde soru kökünün istediği kazanım ile seçeneğin verdiği bilgiyi eşleştirmemekten olur." },
      ...(lastWrong.learningOutcome ? [{ label: "Kazanım", body: lastWrong.learningOutcome }] : []),
      ...(lastWrong.wrongOptionAnalysis?.[lastWrong.yourAnswer] ? [{ label: "Yanlış şık analizi", body: lastWrong.wrongOptionAnalysis[lastWrong.yourAnswer] }] : []),
      ...(lastWrong.examTip ? [{ label: "Sınav ipucu", body: lastWrong.examTip }] : []),
      { label: "Benzer mini soru", body: questionSections(focusTopic, false)[0]?.body || "Aynı kazanımdan bir soru daha çöz." },
    ];
  }

function planSections() {
    const first = weakPlan[0]?.topic || focusTopic.name;
    const second = weakPlan[1]?.topic || topicQuestions[1]?.topic || "yanlış analizi";
    return [
      { label: "1. gün - Kısa tekrar", body: `${first}: 6 dakika konu özeti, ardından 5 orta seviye soru.` },
      { label: "2. gün - Yanlış avı", body: `${first} ve ${second}: yanlış seçeneklerin neden elendiğini yazarak 10 soru.` },
      { label: "3. gün - LGS modu", body: `${first}: 15 dakikalık boss test. Hedef: en az %75 doğruluk.` },
      { label: "Kural", body: "Plan kısa kalmalı. Her gün biten tek küçük hedef, uzun ama dağınık çalışmadan daha iyi sonuç verir." },
    ];
  }

  function replyFor(text) {
    const analysis = analyzeDerslitMessage(text, {
      lesson: focusSubjectName,
      topic: focusTopicName,
      currentPage: "derslit",
      lastWrongQuestion: lastWrong || null,
    });
    const topic = topicFromAnalysis(analysis, text);
    if (analysis.intent === "greeting") {
      return {
        from: "ai",
        title: "Derslit",
        text: "Merhaba! Hangi dersten çalışmak istersin? Konu anlatabilir, soru çözebilir veya mini test hazırlayabilirim.",
      };
    }
    if (analysis.needsClarification) return { from: "ai", title: "Derslit yönlendirmesi", text: analysis.clarifyingResponse };
    if (analysis.intent === "explain_mistake") return { from: "ai", title: "Yanlış analizi", sections: wrongSections() };
    if (analysis.intent === "study_plan") return { from: "ai", title: "3 günlük çalışma planı", sections: planSections() };
    if (["ask_quiz", "lgs_question", "harder", "solve_question"].includes(analysis.intent)) {
      return {
        from: "ai",
        title: ["lgs_question", "harder"].includes(analysis.intent) ? "LGS tarzı soru" : "Mini kontrol sorusu",
        sections: questionSections(topic, ["lgs_question", "harder"].includes(analysis.intent)),
      };
    }
    if (analysis.intent === "simplify") return { from: "ai", title: `${topic.name} daha basit anlatım`, sections: sectionsForTopic(topic, "simple") };
    if (analysis.intent === "summarize") return { from: "ai", title: `${topic.name} kısa özet`, sections: sectionsForTopic(topic, "summary") };
    if (analysis.intent === "table") {
      return {
        from: "ai",
        title: `${topic.name} tabloyla anlatım`,
        sections: [
          { label: "Kural", body: sectionsForTopic(topic, "explain")[0]?.body || "Önce temel kuralı belirle." },
          { label: "Örnek", body: sectionsForTopic(topic, "explain")[2]?.body || "Örnek üzerinde kuralı uygula." },
          { label: "Sınavda dikkat", body: sectionsForTopic(topic, "summary")[1]?.body || "Soru kökünü dikkatli oku." },
        ],
      };
    }
    if (analysis.intent === "flashcard") {
      return {
        from: "ai",
        title: `${topic.name} tekrar kartları`,
        sections: [
          { label: "Kart 1", body: `Soru: ${topic.name} konusunun temel kuralı nedir?\nCevap: ${sectionsForTopic(topic, "explain")[0]?.body || "Kuralı örnek üzerinde uygulamaktır."}` },
          { label: "Kart 2", body: `Soru: LGS'de ilk neye dikkat etmelisin?\nCevap: ${sectionsForTopic(topic, "summary")[1]?.body || "Soru kökünün istediği bilgiye."}` },
        ],
      };
    }
    if (normalizeText(text).includes("örnek")) {
      const content = topicData(topic);
      const examples = (content?.examples || []).slice(0, 3).map((item, index) => ({ label: `${index + 1}. örnek`, body: `${item.caseText} ${item.explanation}` }));
      return { from: "ai", title: `${topic.name} örnekleri`, sections: examples.length ? examples : sectionsForTopic(topic, "simple") };
    }
    return { from: "ai", title: `${topic.name} konu koçu`, sections: sectionsForTopic(topic, "explain") };
  }

  function actionsForMessage(message) {
    if (Array.isArray(message?.actions) && message.actions.length) {
      return message.actions
        .filter((item) => item?.label && item?.href)
        .map((item) => ({
          label: item.label,
          action: () => navigate(item.href),
        }));
    }
    const targetTopic = focusTopic.id;
    const title = String(message?.title || "");
    if (title.includes("Yanlış")) {
      return [
        { label: "Yanlışlara git", action: () => navigate("/app/wrongs") },
        { label: "Benzer 5 soru", action: () => navigate(`/app/quiz/${targetTopic}?count=5&mode=weakness`) },
      ];
    }
    if (title.includes("plan") || title.includes("Plan")) {
      return [
        { label: "Bugünkü teste başla", action: () => navigate(coachContext.route.nextAction) },
        { label: "İstatistiklere bak", action: () => navigate("/app/stats") },
      ];
    }
    if (title.includes("özet") || title.includes("Özet") || title.includes("anlat") || title.includes("koçu")) {
      return [
        { label: "Not defterine git", action: () => navigate(`/app/notes?topic=${encodeURIComponent(focusTopicName)}`) },
        { label: "5 soru çöz", action: () => navigate(`/app/quiz/${targetTopic}?count=5&mode=learned`) },
      ];
    }
    return [
      { label: "Konuya git", action: () => navigate(`/app/lesson/${targetTopic}/mini-anlatim`) },
      { label: "Mini test", action: () => navigate(`/app/quiz/${targetTopic}?count=5`) },
    ];
  }

  function scrollCoachToBottom() {
    window.setTimeout(() => messagesEndRef.current?.scrollIntoView({ behavior: "smooth", block: "end" }), 50);
  }

  function resetCoachChat() {
    setMessages([initialCoachMessage]);
    setInput("");
    setInputNotice("");
  }

  function modeForDerslit(analysis = {}) {
    if (analysis.intent === "study_plan") return "study_plan";
    if (analysis.intent === "explain_mistake" || analysis.intent === "solve_question") return "explain";
    if (["ask_quiz", "lgs_question", "harder"].includes(analysis.intent)) return "test_recommendation";
    if (["simplify", "summarize", "table", "flashcard", "explain_topic"].includes(analysis.intent)) return "coach";
    return "general";
  }

  async function copyLastCoachAnswer() {
    const lastAnswer = [...messages].reverse().find((message) => message.from === "ai");
    const text = [
      lastAnswer?.title,
      lastAnswer?.text,
      ...(lastAnswer?.sections || []).map((section) => `${section.label}: ${section.body}`),
    ].filter(Boolean).join("\n\n");
    if (!text) {
      setInputNotice("Kopyalanacak Derslit cevabı yok.");
      return;
    }
    try {
      await navigator.clipboard?.writeText(text);
      setInputNotice("Son Derslit cevabı kopyalandı.");
    } catch {
      setInputNotice("Tarayıcı kopyalamaya izin vermedi. Cevabı seçerek kopyalayabilirsin.");
    }
  }

  async function send(text = input) {
    const validation = validateDerslitInput(text);
    if (!validation.ok) {
      setInputNotice(validation.message);
      return;
    }
    setInputNotice(validation.message || "");
    const backendContext = {
      grade: game.state.grade,
      lesson: focusSubjectName,
      topic: focusTopicName,
      currentPage: "derslit",
      userLevel: game.state.level,
      lastWrongQuestion: lastWrong || null,
      previousContextSummary: messages
        .slice(-6)
        .map((message) => `${message.from === "me" ? "Öğrenci" : "Derslit"}: ${message.text || message.title || ""}`)
        .filter(Boolean)
        .join("\n"),
    };
    const backendPayload = await buildDerslitBackendPayload({
      message: text,
      context: backendContext,
    });
    const derslitMode = modeForDerslit(backendPayload.analysis);
    setMessages((current) => [...current, { from: "me", text }]);
    setInput("");
    setTyping(true);
    scrollCoachToBottom();

    try {
      const backendAnswer = await requestDerslitBackendAnswer({
        message: text,
        context: backendContext,
        mode: derslitMode,
        payload: { ...backendPayload, mode: derslitMode, subject: focusSubjectName, topic: focusTopicName, questionId: lastWrong?.questionId || null },
      });
      setMessages((current) => [
        ...current,
        {
          from: "ai",
          title: backendAnswer.title || "Derslit cevabı",
          text: backendAnswer.answer || backendAnswer.text,
          sections: backendAnswer.sections,
          tasks: backendAnswer.tasks,
          actions: backendAnswer.actions,
          type: backendAnswer.type,
          confidence: backendAnswer.confidence,
          source: backendAnswer.source,
          datasetMatch: backendAnswer.matchedExample,
        },
      ]);
    } catch {
      const fallbackMessage = await datasetFallbackMessage(text, backendContext);
      setMessages((current) => [...current, fallbackMessage || replyFor(text)]);
    } finally {
      setTyping(false);
      scrollCoachToBottom();
    }
  }

  return (
    <section className="page-enter space-y-5">
      <div className="kk-coach-hero relative overflow-hidden rounded-[2.25rem] bg-gradient-to-br from-indigo-600 via-violet-500 to-violet-700 p-6 text-white shadow-2xl shadow-indigo-500/20 md:p-7">
        <div className="absolute -right-16 -top-20 h-56 w-56 rounded-full bg-white/18 blur-3xl" />
        <div className="relative z-10 grid gap-5 lg:grid-cols-[1fr_18rem] lg:items-center">
          <div>
            <div className="kk-coach-kicker inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/14 px-4 py-2 text-sm font-black backdrop-blur">
              <Sparkles size={16} /> Kişisel ders koçun
            </div>
            <h1 className="mt-4 text-4xl font-black leading-tight md:text-5xl">Derslit</h1>
            <p className="mt-3 max-w-2xl font-bold leading-7 text-white/82">Takıldığın konuyu anlatır, yanlışını açıklar, sana soru sorar ve kısa çalışma planı çıkarır.</p>
            <div className="kk-coach-focus mt-5 rounded-3xl border border-white/16 bg-white/14 p-4 font-bold backdrop-blur">
              {coachContext.message} Hazırlık puanın %{coachContext.readinessScore}. Bugün önce kısa tekrar, sonra kişisel mini test mantıklı.
            </div>
          </div>
          <div className="kk-coach-action rounded-[1.8rem] border border-white/16 bg-indigo-900/22 p-4 text-center shadow-inner backdrop-blur">
            <div className="mx-auto grid h-20 w-20 place-items-center rounded-[1.4rem] bg-white shadow-xl">
              <img src={brandConfig.profileImage} alt="Derslit" className="h-full w-full rounded-[1.4rem] object-cover" />
            </div>
            <p className="mt-3 text-sm font-black text-white/70">Önerilen aksiyon</p>
            <p className="mt-1 text-xl font-black">{openWrongs.length ? "Yanlış analizi" : "Mini soru"}</p>
          </div>
        </div>
      </div>

      <div className="grid gap-5 2xl:grid-cols-[minmax(0,1fr)_21rem]">
        <div className="space-y-5">
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {actionCards.map(({ title, detail, icon: Icon, prompt }) => (
              <button key={title} type="button" onClick={() => send(prompt)} className="interactive-card premium-card rounded-[1.6rem] p-4 text-left">
                <div className="grid h-11 w-11 place-items-center rounded-2xl bg-gradient-to-br from-indigo-600 to-violet-400 text-white shadow-lg shadow-indigo-400/20"><Icon size={19} /></div>
                <h3 className="mt-3 font-black text-slate-900">{title}</h3>
                <p className="mt-1 text-sm font-bold leading-5 text-slate-500">{detail}</p>
              </button>
            ))}
          </div>

          <div ref={chatRef} className="chat-panel premium-card scroll-mt-6 overflow-hidden rounded-[2.25rem] p-4">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-xl font-black text-slate-900">Derslit sohbeti</h2>
                <p className="text-sm font-bold text-slate-500">{focusSubjectName} · {focusTopicName}</p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button type="button" onClick={copyLastCoachAnswer} className="button-pop rounded-2xl border border-white/70 bg-white/80 px-3 py-2 text-xs font-black text-indigo-700 shadow-sm hover:bg-indigo-600 hover:text-white">Kopyala</button>
                <button type="button" onClick={resetCoachChat} className="button-pop rounded-2xl border border-white/70 bg-white/80 px-3 py-2 text-xs font-black text-violet-700 shadow-sm hover:bg-violet-600 hover:text-white">Yeni sohbet</button>
                <button type="button" onClick={resetCoachChat} className="button-pop rounded-2xl border border-white/70 bg-white/80 px-3 py-2 text-xs font-black text-rose-700 shadow-sm hover:bg-rose-600 hover:text-white">Temizle</button>
              </div>
            </div>
            <div className="min-h-[520px] space-y-4 overflow-y-auto rounded-3xl bg-gradient-to-br from-slate-50 via-indigo-50/60 to-violet-50 p-4">
              {messages.map((message, index) => <CoachMessage key={`${message.from}-${index}`} message={message} actions={message.from === "ai" ? actionsForMessage(message) : []} />)}
              {typing ? (
                <div className="flex items-center gap-3">
                  <div className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-violet-500 to-indigo-500 text-white shadow-lg"><Bot size={18} /></div>
                  <div className="typing-dots rounded-3xl bg-white p-4 font-black text-slate-500 shadow-sm">AI yazıyor</div>
                </div>
              ) : null}
              <div ref={messagesEndRef} className="h-1" />
            </div>
            <div className="mt-4 flex flex-wrap gap-2 pb-1">
              {quick.map((item) => <button key={item} onClick={() => send(item)} className="button-pop rounded-full border border-white/70 bg-white/72 px-4 py-2 text-sm font-black text-violet-700 shadow-sm shadow-violet-200/40 backdrop-blur hover:bg-violet-600 hover:text-white">{item}</button>)}
            </div>
            <div className="mt-4 space-y-2">
              <div className="flex flex-col gap-2 sm:flex-row">
                <textarea
                  value={input}
                  onChange={(event) => {
                    setInput(event.target.value);
                    const validation = validateDerslitInput(event.target.value);
                    setInputNotice(validation.severity === "warning" || !validation.ok ? validation.message : "");
                  }}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" && !event.shiftKey) {
                      event.preventDefault();
                      send();
                    }
                  }}
                  className={`glass-card min-h-14 min-w-0 flex-1 resize-none rounded-2xl p-4 font-bold outline-indigo-400 ${
                    inputNotice ? "ring-2 ring-amber-300/70" : ""
                  }`}
                  placeholder="Dersle ilgili sorunu, metnini veya çözmek istediğin soruyu yaz..."
                />
                <PrimaryButton onClick={() => send()} icon={Send}>Gönder</PrimaryButton>
              </div>
              <div className="flex flex-col gap-1 px-1 text-xs font-black text-slate-500 sm:flex-row sm:items-center sm:justify-between dark:text-slate-300">
                <span>{counterText}</span>
                <span className="text-indigo-700 dark:text-violet-200">Uzun metinleri parça parça yazarsan Derslit daha net cevap verir.</span>
              </div>
              {inputNotice ? (
                <p className={`rounded-2xl px-4 py-3 text-sm font-black ${
                  inputValidation.ok ? "bg-amber-100 text-amber-800 dark:bg-amber-400/15 dark:text-amber-100" : "bg-rose-100 text-rose-800 dark:bg-rose-400/15 dark:text-rose-100"
                }`}>
                  {inputNotice}
                </p>
              ) : null}
            </div>
          </div>
        </div>

        <aside className="space-y-4 2xl:sticky 2xl:top-6 2xl:self-start">
          <CoachSideCard title="Öğrenci durumu" icon={Brain}>
            <div className="grid grid-cols-2 gap-2">
              <CoachMetric label="Seviye" value={game.state.level || Math.max(1, Math.floor((game.state.xp || 0) / 250) + 1)} />
              <CoachMetric label="Seri" value={`${game.state.streak || 0} gün`} />
              <CoachMetric label="Hazırlık" value={`%${coachContext.readinessScore}`} />
              <CoachMetric label="Açık yanlış" value={openWrongs.length} />
            </div>
          </CoachSideCard>
          <CoachSideCard title="Zayıf konu" icon={Target}>
            <h3 className="text-xl font-black text-slate-900">{focusTopic.name}</h3>
            <p className="mt-1 text-sm font-bold text-slate-500">{focusSubject.name} · ustalık %{mastery}</p>
            <div className="mt-3 h-3 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-gradient-to-r from-indigo-600 to-violet-400" style={{ width: `${mastery}%` }} /></div>
            <div className="mt-3 grid gap-2">
              <button onClick={() => navigate(`/app/lesson/${focusTopic.id}/mini-anlatim`)} className="button-pop rounded-2xl bg-gradient-to-r from-indigo-600 to-violet-400 px-4 py-3 font-black text-white">Konu anlatımı</button>
              <button onClick={() => navigate(`/app/quiz/${focusTopic.id}?count=5`)} className="button-pop rounded-2xl border border-white/70 bg-white/75 px-4 py-3 font-black text-indigo-700 shadow-sm">Hızlı test</button>
            </div>
          </CoachSideCard>
          <CoachSideCard title="Son yanlış" icon={MessageCircle}>
            {lastWrong ? (
              <>
                <p className="font-black text-slate-900">{lastWrong.topic}</p>
                <p className="mt-1 text-sm font-bold text-slate-500">Cevabın: {lastWrong.yourAnswer}</p>
                <button onClick={() => send("Yanlışımı açıkla")} className="button-pop mt-3 w-full rounded-2xl border border-white/70 bg-white/75 px-4 py-3 font-black text-violet-700 shadow-sm">Derslit ile açıkla</button>
              </>
            ) : (
              <p className="font-bold leading-6 text-slate-500">Açık yanlış yok. Yeni analiz için mini test çözebilirsin.</p>
            )}
          </CoachSideCard>
          <CoachSideCard title="Önerilen aksiyon" icon={Lightbulb}>
            <p className="font-bold leading-6 text-slate-500">{openWrongs.length ? "Son yanlışını incele, sonra aynı konudan 5 benzer soru çöz." : `${focusTopic.name} için kısa tekrar + 5 soruluk test önerilir.`}</p>
            <button onClick={() => send(openWrongs.length ? "Yanlışımı açıkla" : "Bana soru sor")} className="button-pop mt-3 w-full rounded-2xl bg-gradient-to-r from-violet-600 to-indigo-600 px-4 py-3 font-black text-white shadow-lg shadow-violet-400/20">Koçla başla</button>
          </CoachSideCard>
        </aside>
      </div>
    </section>
  );
}

function CoachMessage({ message, actions = [] }) {
  const isUser = message.from === "me";
  return (
    <div className={`flex gap-3 ${isUser ? "justify-end" : ""}`}>
      {!isUser ? <div className="kk-coach-avatar grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-violet-500 to-indigo-500 text-white shadow-lg"><Bot size={18} /></div> : null}
      <div className={`kk-coach-message ${isUser ? "is-user" : "is-ai"} max-w-[88%] rounded-3xl p-4 shadow-sm ${isUser ? "bg-gradient-to-br from-indigo-600 to-violet-500 text-white shadow-indigo-500/20" : "bg-white text-slate-700"}`}>
        {message.title ? <h3 className={`font-black ${isUser ? "text-white" : "text-slate-900"}`}>{message.title}</h3> : null}
        {message.text ? <p className="mt-1 whitespace-pre-line font-semibold leading-7">{message.text}</p> : null}
        {message.sections?.length ? (
          <div className="mt-3 space-y-2">
            {message.sections.map((section) => (
              <div key={section.label} className={`rounded-2xl p-3 ${isUser ? "bg-white/12" : "bg-slate-50"}`}>
                <p className={`text-xs font-black uppercase tracking-[0.1em] ${isUser ? "text-white/72" : "text-indigo-700"}`}>{section.label}</p>
                <p className="mt-1 whitespace-pre-line text-sm font-bold leading-6">{section.body}</p>
              </div>
            ))}
          </div>
        ) : null}
        {!isUser && message.tasks?.length ? (
          <div className="mt-3 space-y-2">
            {message.tasks.map((task, index) => (
              <div key={`${task.title}-${index}`} className="rounded-2xl border border-indigo-100 bg-indigo-50/70 p-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-black text-slate-900">{task.title}</p>
                    <p className="mt-1 truncate text-xs font-black text-indigo-700">{task.subject || "Ders"} · {task.topic || "Konu"}</p>
                  </div>
                  <span className="shrink-0 rounded-full bg-white px-2.5 py-1 text-xs font-black text-slate-700 shadow-sm">
                    {task.questionCount ? `${task.questionCount} soru` : `${task.durationMinutes || 8} dk`}
                  </span>
                </div>
              </div>
            ))}
          </div>
        ) : null}
        {!isUser && (message.confidence || message.source) ? (
          <div className="mt-3 flex flex-wrap gap-2 text-[11px] font-black uppercase tracking-[0.08em] text-slate-400">
            {message.source ? <span>{message.source === "live_ai" ? "Canlı AI" : "Güvenli öneri"}</span> : null}
            {message.confidence ? <span>Güven: {message.confidence}</span> : null}
          </div>
        ) : null}
        {!isUser && actions.length ? (
          <div className="mt-3 flex flex-wrap gap-2">
            {actions.map((item) => (
              <button key={item.label} type="button" onClick={item.action} className="kk-coach-message-action button-pop rounded-2xl bg-indigo-900 px-3 py-2 text-xs font-black text-white shadow-lg shadow-slate-300/30">
                {item.label}
              </button>
            ))}
          </div>
        ) : null}
      </div>
    </div>
  );
}

function CoachSideCard({ title, icon: Icon, children }) {
  return (
    <div className="premium-card rounded-[1.7rem] p-4">
      <div className="mb-3 flex items-center gap-2 font-black text-slate-900"><Icon size={19} className="text-indigo-600" /> {title}</div>
      {children}
    </div>
  );
}

function CoachMetric({ label, value }) {
  return (
    <div className="rounded-2xl border border-white/70 bg-white/70 p-3 shadow-inner backdrop-blur">
      <p className="text-xs font-black uppercase tracking-[0.08em] text-slate-500">{label}</p>
      <p className="mt-1 text-lg font-black text-slate-900">{value}</p>
    </div>
  );
}

const noteTypes = [
  { id: "summary", label: "Konu özeti" },
  { id: "formula", label: "Formül notu" },
  { id: "mistake", label: "Yanlış notu" },
  { id: "exam_tip", label: "Sınav taktiği" },
  { id: "quick_review", label: "Kısa tekrar" },
];

const noteTags = ["LGS", "zor", "tekrar", "önemli", "yanlışım", "formül"];

const noteTemplates = {
  summary: "Tanım:\n\nKural:\n\nÖrnek:\n\nLGS ipucu:\n\nMini özet:",
  mistake: "Soru konusu:\n\nBenim hatam:\n\nDoğru kural:\n\nBenzer soruda dikkat edeceğim şey:\n\nKısa örnek:",
  formula: "Konu:\n\nFormül / kural:\n\nNerede kullanılır?\n\nÖrnek:\n\nDikkat:",
  exam_tip: "Soru tipi:\n\nİlk bakılacak yer:\n\nEleme taktiği:\n\nYaygın tuzak:\n\nKısa ipucu:",
  quick_review: "3 maddelik tekrar:\n1.\n2.\n3.\n\nKendime kontrol sorusu:",
};

function emptyNote(overrides = {}) {
  const firstSubject = subjects[0];
  const firstTopic = topics.find((topic) => topic.subjectId === firstSubject.id);
  return {
    id: "",
    title: "",
    lesson: firstSubject.name,
    topic: firstTopic?.name || "",
    type: "summary",
    content: "",
    tags: [],
    isFavorite: false,
    createdAt: "",
    updatedAt: "",
    ...overrides,
  };
}

function notePreview(note) {
  const text = String(note.content || "").replace(/\s+/g, " ").trim();
  return text || "Henüz içerik yazılmadı.";
}

function relativeTime(value) {
  if (!value) return "az önce";
  const diff = Date.now() - new Date(value).getTime();
  if (Number.isNaN(diff) || diff < 60_000) return "az önce";
  const minutes = Math.floor(diff / 60_000);
  if (minutes < 60) return `${minutes} dk önce`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} saat önce`;
  return `${Math.floor(hours / 24)} gün önce`;
}

function formatProfileDate(value) {
  if (!value) return "";
  const date = new Date(value);
  const year = date.getFullYear();
  if (Number.isNaN(date.getTime()) || year < 2020) return "";
  return new Intl.DateTimeFormat("tr-TR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(date);
}

function escapeHtml(value = "") {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function noteTextToHtml(value = "") {
  return escapeHtml(value)
    .replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>")
    .replace(/\n/g, "<br />");
}

export function SummariesPage() {
  const game = useGame();
  const [searchParams] = useSearchParams();
  const topicParam = searchParams.get("topic");
  const topicFromParam = topics.find((topic) => topic.name === topicParam || topic.id === topicParam);
  const initialNote = topicFromParam
    ? emptyNote({
        title: `${topicFromParam.name} notu`,
        lesson: subjectOf(topicFromParam).name,
        topic: topicFromParam.name,
        type: "summary",
        tags: ["derslit", "tekrar"],
      })
    : null;
  const [search, setSearch] = useState("");
  const deferredSearch = useDeferredValue(search);
  const [lessonFilter, setLessonFilter] = useState("Tümü");
  const [topicFilter, setTopicFilter] = useState("Tümü");
  const [typeFilter, setTypeFilter] = useState("Tümü");
  const [libraryFilter, setLibraryFilter] = useState("all");
  const [sortMode, setSortMode] = useState("updated");
  const [viewMode, setViewMode] = useState("list");
  const [mobilePane, setMobilePane] = useState(topicFromParam ? "editor" : "library");
  const [showFilters, setShowFilters] = useState(false);
  const [quickTitle, setQuickTitle] = useState("");
  const [newTag, setNewTag] = useState("");
  const [selectedId, setSelectedId] = useState(topicFromParam ? "" : game.state.notes?.[0]?.id || "");
  const [draft, setDraft] = useState(() => initialNote || (game.state.notes?.[0] ? { ...game.state.notes[0] } : null));
  const [saveStatus, setSaveStatus] = useState("Kaydedildi");
  const [aiSuggestion, setAiSuggestion] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const editorRef = useRef(null);
  const notes = useMemo(() => game.state.notes || [], [game.state.notes]);
  const [renderedAt] = useState(() => Date.now());
  const { saveNote } = game;
  const selectedSubject = subjects.find((subject) => subject.name === draft?.lesson) || subjects[0];
  const availableTopics = topics.filter((topic) => topic.subjectId === selectedSubject.id);
  const favoriteCount = notes.filter((note) => note.isFavorite).length;
  const weekAgo = renderedAt - 7 * 24 * 60 * 60 * 1000;
  const weeklyCount = notes.filter((note) => new Date(note.createdAt || note.updatedAt || 0).getTime() >= weekAgo).length;
  const lessonCounts = notes.reduce((acc, note) => ({ ...acc, [note.lesson]: (acc[note.lesson] || 0) + 1 }), {});
  const topLesson = Object.entries(lessonCounts).sort((a, b) => b[1] - a[1])[0]?.[0] || "Henüz yok";
  const allTags = Array.from(new Set(notes.flatMap((note) => note.tags || []))).sort((a, b) => a.localeCompare(b, "tr"));
  const wordCount = String(draft?.content || "").trim() ? String(draft.content).trim().split(/\s+/).length : 0;
  const characterCount = String(draft?.content || "").length;
  const topicFilterOptions = topics
    .filter((topic) => lessonFilter === "Tümü" || subjectOf(topic).name === lessonFilter)
    .map((topic) => topic.name);
  const filteredNotes = notes.filter((note) => {
    const text = `${note.title} ${note.lesson} ${note.topic} ${note.content} ${(note.tags || []).join(" ")}`.toLocaleLowerCase("tr");
    const queryMatch = !deferredSearch.trim() || text.includes(deferredSearch.toLocaleLowerCase("tr"));
    const lessonMatch = lessonFilter === "Tümü" || note.lesson === lessonFilter;
    const topicMatch = topicFilter === "Tümü" || note.topic === topicFilter;
    const typeMatch = typeFilter === "Tümü" || note.type === typeFilter;
    const libraryMatch = libraryFilter === "all" || (libraryFilter === "favorites" && note.isFavorite) || (libraryFilter === "recent" && new Date(note.updatedAt || note.createdAt || 0).getTime() >= weekAgo);
    return queryMatch && lessonMatch && topicMatch && typeMatch && libraryMatch;
  }).sort((a, b) => {
    if (a.isFavorite !== b.isFavorite) return Number(b.isFavorite) - Number(a.isFavorite);
    if (sortMode === "title") return String(a.title || "Başlıksız Not").localeCompare(String(b.title || "Başlıksız Not"), "tr");
    if (sortMode === "lesson") return String(a.lesson || "").localeCompare(String(b.lesson || ""), "tr");
    return new Date(b.updatedAt || b.createdAt || 0).getTime() - new Date(a.updatedAt || a.createdAt || 0).getTime();
  });

  useEffect(() => {
    if (!draft) return undefined;
    const timer = window.setTimeout(() => {
      const saved = saveNote(draft);
      if (!selectedId) setSelectedId(saved.id);
      setDraft((current) => (current && !current.id ? { ...current, id: saved.id, createdAt: saved.createdAt, updatedAt: saved.updatedAt } : current));
      setSaveStatus("Kaydedildi");
    }, 650);
    return () => window.clearTimeout(timer);
  }, [draft, saveNote, selectedId]);

  function createNote(type = "summary") {
    const next = emptyNote({
      type,
      title: "",
      content: "",
      tags: type === "mistake" ? ["yanlışım", "tekrar"] : ["tekrar"],
    });
    setSelectedId("");
    setDraft(next);
    setAiSuggestion(null);
    setMobilePane("editor");
  }

  function quickCreateNote(event) {
    event.preventDefault();
    const title = quickTitle.trim();
    const next = emptyNote({ title, type: "summary", tags: ["tekrar"] });
    setSelectedId("");
    setDraft(next);
    setAiSuggestion(null);
    setQuickTitle("");
    setMobilePane("editor");
  }

  function selectNote(note) {
    setSelectedId(note.id);
    setDraft({ ...note });
    setAiSuggestion(null);
    setMobilePane("editor");
  }

  function updateDraft(patch) {
    setSaveStatus("Kaydediliyor...");
    setDraft((current) => {
      const base = current || emptyNote();
      const next = { ...base, ...patch };
      if (patch.lesson && patch.lesson !== base.lesson) {
        const subject = subjects.find((item) => item.name === patch.lesson);
        const firstTopic = topics.find((topic) => topic.subjectId === subject?.id);
        next.topic = firstTopic?.name || "";
      }
      return next;
    });
  }

  function toggleTag(tag) {
    const current = draft?.tags || [];
    updateDraft({ tags: current.includes(tag) ? current.filter((item) => item !== tag) : [...current, tag] });
  }

  function addCustomTag(event) {
    event.preventDefault();
    const tag = newTag.trim().replace(/^#/, "").replace(/\s+/g, "-").toLocaleLowerCase("tr");
    if (!tag || draft?.tags?.includes(tag)) {
      setNewTag("");
      return;
    }
    updateDraft({ tags: [...(draft?.tags || []), tag] });
    setNewTag("");
  }

  function applyTemplate(type) {
    updateDraft({
      type,
      content: draft?.content ? `${draft.content}\n\n${noteTemplates[type]}` : noteTemplates[type],
    });
  }

  function deleteNote() {
    if (!deleteTarget) return;
    game.deleteNote(deleteTarget.id);
    if (selectedId === deleteTarget.id) {
      const next = notes.find((note) => note.id !== deleteTarget.id);
      setSelectedId(next?.id || "");
      setDraft(next ? { ...next } : null);
      if (!next) setMobilePane("library");
    }
    setDeleteTarget(null);
  }

  function buildAiSuggestion(kind) {
    const note = draft || emptyNote();
    const topic = topics.find((item) => item.name === note.topic);
    const content = topic ? getCourseReviewTopicContent(topic) || topicContents[topic.id] : null;
    const lastWrong = (game.state.wrongs || []).find((wrong) => !wrong.fixed);
    const baseTopic = note.topic || lastWrong?.topic || "seçili konu";
    const titleMap = {
      tidy: "Düzenlenmiş not önerisi",
      short: "Kısa özet önerisi",
      tips: "LGS ipuçları",
      quiz: "Mini test",
      flashcard: "Flashcard seti",
      simple: "Daha basit anlatım",
      mistake: "Yanlış notu taslağı",
    };
    const bodyMap = {
      tidy: `Başlık: ${note.title || baseTopic}\n\nAna fikir:\n${content?.definition || note.content || `${baseTopic} için temel kuralı netleştir.`}\n\nDüzenli not:\n- Tanımı bir cümleyle yaz.\n- Kuralı örnek üzerinde göster.\n- LGS'de hangi tuzağa dikkat edeceğini ekle.`,
      short: `${baseTopic} kısa özeti:\n${content?.miniSummary || "Önce kavramı tanı, sonra örnekte uygula, en son benzer soruyla kontrol et."}`,
      tips: `LGS ipuçları:\n${(content?.lgsTips || ["Soru kökünü önce oku.", "Verilen bilgide kanıt ara.", "Çeldiricileri neden elediğini kendine söyle."]).slice(0, 4).map((item) => `- ${item}`).join("\n")}`,
      quiz: `Mini test:\n1. ${content?.quickCheckQuestions?.[0]?.question || `${baseTopic} konusunun temel kuralı nedir?`}\n2. Bu konuda en çok hangi hata yapılır?\n3. Kendi örneğini yaz ve doğru kuralı uygula.`,
      flashcard: `Flashcardlar:\nS: ${baseTopic} nedir?\nC: ${content?.definition || "Konuya ait temel kavram ve kuraldır."}\n\nS: LGS'de ilk neye bakılır?\nC: Soru kökünün istediği kazanıma ve verilen kanıta.`,
      simple: `${baseTopic} daha basit anlatım:\nBu konuyu önce günlük bir örnek gibi düşün. Kuralı ezberlemek yerine verilen örnekte ne değişiyor, ne sabit kalıyor onu bul. Sonra aynı mantığı seçeneklere uygula.`,
      mistake: `Yanlış notu:\nSoru konusu: ${lastWrong?.topic || baseTopic}\nBenim hatam: ${lastWrong ? `"${lastWrong.yourAnswer}" seçtim.` : "Henüz seçili yanlış yok."}\nDoğru kural: ${lastWrong?.explanation || content?.definition || "Kuralı örnek üzerinde tekrar et."}\nBenzer soruda dikkat: Önce kazanımı belirle, sonra seçenekleri eleyerek ilerle.`,
    };
    setAiSuggestion({ title: titleMap[kind], content: bodyMap[kind] });
  }

  function appendSuggestion() {
    if (!aiSuggestion) return;
    updateDraft({ content: `${draft?.content || ""}\n\n${aiSuggestion.title}\n${aiSuggestion.content}`.trim() });
    setAiSuggestion(null);
  }

  function insertSnippet(snippet) {
    updateDraft({ content: `${draft?.content || ""}\n\n${snippet}`.trim() });
  }

  function formatSelection(prefix, suffix = "", placeholder = "metin") {
    const editor = editorRef.current;
    const content = draft?.content || "";
    if (!editor) {
      insertSnippet(`${prefix}${placeholder}${suffix}`);
      return;
    }
    const start = editor.selectionStart ?? content.length;
    const end = editor.selectionEnd ?? start;
    const selected = content.slice(start, end) || placeholder;
    const inserted = `${prefix}${selected}${suffix}`;
    updateDraft({ content: `${content.slice(0, start)}${inserted}${content.slice(end)}` });
    window.requestAnimationFrame(() => {
      editor.focus();
      editor.setSelectionRange(start + prefix.length, start + prefix.length + selected.length);
    });
  }

  function saveNow() {
    if (!draft) return;
    const saved = saveNote(draft);
    setSelectedId(saved.id);
    setDraft({ ...saved });
    setSaveStatus("Kaydedildi");
  }

  function handleNotesShortcut(event) {
    if (!(event.ctrlKey || event.metaKey)) return;
    if (event.key.toLocaleLowerCase("tr") === "s") {
      event.preventDefault();
      saveNow();
    }
    if (event.key.toLocaleLowerCase("tr") === "n") {
      event.preventDefault();
      createNote("summary");
    }
  }

  function printDraft() {
    if (!draft) return;
    const printWindow = window.open("", "_blank", "noopener,noreferrer,width=980,height=720");
    if (!printWindow) return;
    const title = draft.title || "KonuKazan Notu";
    printWindow.document.write(`<!doctype html>
      <html lang="tr">
        <head>
          <meta charset="utf-8" />
          <title>${escapeHtml(title)}</title>
          <style>
            @page { margin: 18mm; }
            body { font-family: Inter, Arial, sans-serif; color: #0f172a; line-height: 1.65; }
            .meta { color: #64748b; font-size: 12px; font-weight: 700; margin-bottom: 24px; }
            h1 { font-size: 30px; margin: 0 0 8px; }
            article { font-size: 15px; white-space: normal; }
          </style>
        </head>
        <body>
          <h1>${escapeHtml(title)}</h1>
          <div class="meta">${escapeHtml(draft.lesson)} · ${escapeHtml(draft.topic)} · KonuKazan</div>
          <article>${noteTextToHtml(draft.content || "")}</article>
          <script>window.onload = () => { window.print(); window.setTimeout(() => window.close(), 300); };</script>
        </body>
      </html>`);
    printWindow.document.close();
  }

  function saveSuggestionAsNote() {
    if (!aiSuggestion) return;
    const note = draft || emptyNote();
    const saved = saveNote({
      ...note,
      id: "",
      title: aiSuggestion.title,
      content: aiSuggestion.content,
      tags: Array.from(new Set([...(note.tags || []), "derslit"])),
      isFavorite: false,
    });
    setSelectedId(saved.id);
    setDraft({ ...saved });
    setAiSuggestion(null);
    setSaveStatus("Kaydedildi");
  }

  return (
    <section className="kk-notes-page kk-notes-v2 page-enter" onKeyDown={handleNotesShortcut}>
      <header className="kk-notes-commandbar">
        <div className="kk-notes-commandbar-copy">
          <span className="kk-notes-eyebrow"><NotebookPen size={15} /> Çalışma defterim</span>
          <div>
            <h1>Notlar</h1>
            <p>Düşünceni yakala, dersine bağla, sınavdan önce saniyeler içinde bul.</p>
          </div>
        </div>
        <div className="kk-notes-commandbar-actions">
          <span className="kk-notes-sync"><Check size={14} /> Supabase ile eşitlenir</span>
          <button type="button" className="kk-notes-primary-action" onClick={() => createNote("summary")}><Plus size={18} /> Yeni not <kbd>Ctrl N</kbd></button>
        </div>
      </header>

      <form className="kk-notes-quick-capture" onSubmit={quickCreateNote}>
        <div className="kk-notes-quick-icon"><Plus size={20} /></div>
        <input value={quickTitle} onChange={(event) => setQuickTitle(event.target.value)} placeholder="Hızlı bir not başlat…" aria-label="Hızlı not başlığı" />
        <div className="kk-notes-quick-hints">
          <span>{notes.length} not</span>
          <span>{favoriteCount} sabit</span>
        </div>
        <button type="submit">Yazmaya başla <ChevronLeft size={16} /></button>
      </form>

      <div className={`kk-notes-layout ${mobilePane === "editor" ? "is-editor-open" : "is-library-open"}`}>
        <aside className="kk-notes-left">
          <div className="kk-notes-library-head">
            <div>
              <p className="kk-notes-section-kicker">Kütüphane</p>
              <h2>Notlarım</h2>
            </div>
            <div className="kk-notes-view-toggle" aria-label="Not görünümü">
              <button type="button" className={viewMode === "list" ? "is-active" : ""} onClick={() => setViewMode("list")} aria-label="Liste görünümü"><Rows3 size={16} /></button>
              <button type="button" className={viewMode === "grid" ? "is-active" : ""} onClick={() => setViewMode("grid")} aria-label="Kart görünümü"><LayoutGrid size={16} /></button>
            </div>
          </div>

          <div className="kk-notes-library-nav">
            {[
              ["all", "Tüm notlar", notes.length, FolderOpen],
              ["favorites", "Sabitlenenler", favoriteCount, Star],
              ["recent", "Son 7 gün", weeklyCount, Clock],
            ].map(([id, label, count, Icon]) => (
              <button key={id} type="button" className={libraryFilter === id ? "is-active" : ""} onClick={() => setLibraryFilter(id)}><Icon size={16} /><span>{label}</span><b>{count}</b></button>
            ))}
          </div>

          <div className="kk-notes-searchbox">
            <Search size={17} />
            <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Başlık, içerik veya etiket ara" aria-label="Notlarda ara" />
            {search ? <button type="button" onClick={() => setSearch("")} aria-label="Aramayı temizle"><X size={15} /></button> : null}
          </div>

          <div className="kk-notes-library-tools">
            <button type="button" className={showFilters ? "is-active" : ""} onClick={() => setShowFilters((value) => !value)}><Filter size={15} /> Filtrele</button>
            <select value={sortMode} onChange={(event) => setSortMode(event.target.value)} aria-label="Notları sırala">
              <option value="updated">Son düzenlenen</option>
              <option value="title">Başlığa göre</option>
              <option value="lesson">Derse göre</option>
            </select>
          </div>

          {showFilters ? (
            <div className="kk-notes-filter-drawer">
              <SummarySelect value={lessonFilter} onChange={(value) => { setLessonFilter(value); setTopicFilter("Tümü"); }} options={["Tümü", ...subjects.map((subject) => subject.name)]} />
              <SummarySelect value={topicFilter} onChange={setTopicFilter} options={["Tümü", ...topicFilterOptions]} />
              <SummarySelect value={typeFilter} onChange={setTypeFilter} options={["Tümü", ...noteTypes.map((type) => type.id)]} labels={Object.fromEntries(noteTypes.map((type) => [type.id, type.label]))} />
            </div>
          ) : null}

          <div className={`kk-notes-library-list is-${viewMode}`}>
            {filteredNotes.length ? filteredNotes.map((note) => (
              <button key={note.id} type="button" onClick={() => selectNote(note)} className={`kk-note-list-card ${selectedId === note.id ? "is-active" : ""}`}>
                <div className="flex items-start justify-between gap-3">
                  <h3 className="line-clamp-1 font-black text-slate-900">{note.title || "Başlıksız Not"}</h3>
                  <Star size={18} className={note.isFavorite ? "fill-yellow-400 text-yellow-500" : "text-slate-300"} />
                </div>
                <p className="kk-note-list-meta">{note.lesson} <span>·</span> {note.topic}</p>
                <p className="mt-2 line-clamp-2 text-sm font-semibold leading-5 text-slate-500">{notePreview(note)}</p>
                <div className="kk-note-list-footer">
                  <div>{(note.tags || []).slice(0, 2).map((tag) => <span key={tag}>#{tag}</span>)}</div>
                  <time>{relativeTime(note.updatedAt)}</time>
                </div>
              </button>
            )) : (
              <div className="kk-notes-library-empty">
                <div><NotebookPen /></div>
                <h3 className="mt-3 font-black text-slate-900">Henüz notun yok</h3>
                <p>Aramana uygun not bulunamadı. Filtreleri temizleyebilir veya yeni bir not açabilirsin.</p>
                <button type="button" onClick={() => createNote("summary")}><Plus size={15} /> Yeni not</button>
              </div>
            )}
          </div>
        </aside>

        <main className="kk-notes-main kk-summary-editor-shell">
          {draft ? (
            <div className="kk-doc-editor">
              <div className="kk-notes-mobile-editor-head">
                <button type="button" onClick={() => setMobilePane("library")}><ChevronLeft size={18} /> Notlarım</button>
                <span>{saveStatus}</span>
              </div>
              <div className="kk-doc-toolbar">
                <div className="kk-doc-toolbar-row">
                  <EditorIconButton label="Başlık 1" onClick={() => formatSelection("# ", "", "Başlık")}><Heading1 size={18} /></EditorIconButton>
                  <EditorIconButton label="Başlık 2" onClick={() => formatSelection("## ", "", "Alt başlık")}><Heading2 size={17} /></EditorIconButton>
                  <ToolbarDivider />
                  <EditorIconButton label="Kalın" onClick={() => formatSelection("**", "**")}><Bold size={17} /></EditorIconButton>
                  <EditorIconButton label="İtalik" onClick={() => formatSelection("_", "_")}><Italic size={17} /></EditorIconButton>
                  <EditorIconButton label="Altı çizili" onClick={() => formatSelection("__", "__")}><Underline size={17} /></EditorIconButton>
                  <ToolbarDivider />
                  <EditorIconButton label="Bağlantı" onClick={() => insertSnippet("Bağlantı: ")}><LinkIcon size={17} /></EditorIconButton>
                  <EditorIconButton label="Kod" onClick={() => insertSnippet("Kod / formül:\n")}><Code size={17} /></EditorIconButton>
                  <ToolbarDivider />
                  <EditorIconButton label="Madde" onClick={() => formatSelection("- ")}><List size={17} /></EditorIconButton>
                  <EditorIconButton label="Numaralı liste" onClick={() => formatSelection("1. ")}><ListOrdered size={17} /></EditorIconButton>
                  <EditorIconButton label="Kontrol listesi" onClick={() => formatSelection("- [ ] ")}><CheckSquare size={17} /></EditorIconButton>
                  <EditorIconButton label="Alıntı" onClick={() => formatSelection("> ")}><Quote size={17} /></EditorIconButton>
                  <span className="kk-doc-toolbar-spacer" />
                  <span className="kk-doc-save-state"><Check size={13} /> {saveStatus}</span>
                </div>
                <div className="kk-doc-toolbar-row">
                  <InlineEditorSelect value={draft.lesson} onChange={(value) => updateDraft({ lesson: value })} options={subjects.map((subject) => subject.name)} />
                  <InlineEditorSelect value={draft.topic} onChange={(value) => updateDraft({ topic: value })} options={availableTopics.map((topic) => topic.name)} />
                  <InlineEditorSelect value={draft.type} onChange={(value) => updateDraft({ type: value })} options={noteTypes.map((type) => type.id)} labels={Object.fromEntries(noteTypes.map((type) => [type.id, type.label]))} />
                  <ToolbarDivider />
                  <EditorIconButton label="Favori" disabled={!draft.id} onClick={() => { game.toggleNoteFavorite(draft.id); updateDraft({ isFavorite: !draft.isFavorite }); }}><Star size={17} className={draft.isFavorite ? "fill-yellow-400 text-yellow-500" : ""} /></EditorIconButton>
                  <EditorIconButton label="Sil" onClick={() => setDeleteTarget(draft)}><Trash2 size={17} /></EditorIconButton>
                  <ToolbarDivider />
                  <button type="button" onClick={saveNow} className="kk-doc-action primary"><SaveIcon size={15} /> Kaydet <kbd>Ctrl S</kbd></button>
                  <button type="button" onClick={printDraft} className="kk-doc-action"><Printer size={15} /> Çıktı Al</button>
                  <button type="button" onClick={() => insertSnippet(noteTemplates[draft.type] || noteTemplates.summary)} className="kk-doc-action"><Download size={15} /> Şablon</button>
                </div>
              </div>

              <div className="kk-doc-meta-strip">
                <Tag size={15} />
                {Array.from(new Set([...noteTags, ...allTags])).slice(0, 10).map((tag) => (
                  <button key={tag} type="button" onClick={() => toggleTag(tag)} className={`kk-doc-tag ${draft.tags?.includes(tag) ? "is-active" : ""}`}>#{tag}</button>
                ))}
                <form className="kk-doc-tag-form" onSubmit={addCustomTag}>
                  <input value={newTag} onChange={(event) => setNewTag(event.target.value)} placeholder="Etiket ekle" aria-label="Yeni etiket" />
                  <button type="submit" aria-label="Etiketi ekle"><Plus size={14} /></button>
                </form>
              </div>

              <div className="kk-summary-writing-surface kk-doc-page">
                <div className="kk-doc-breadcrumb"><span>{draft.lesson}</span><b>/</b><span>{draft.topic}</span><b>/</b><span>{noteTypes.find((type) => type.id === draft.type)?.label}</span></div>
                <input value={draft.title} onChange={(event) => updateDraft({ title: event.target.value })} className="kk-doc-title-input" placeholder="Not başlığını yaz" />
                <textarea
                  ref={editorRef}
                  value={draft.content}
                  onChange={(event) => updateDraft({ content: event.target.value })}
                  className="kk-summary-textarea w-full resize-y border-0 bg-transparent font-semibold text-slate-800 outline-none placeholder:text-slate-400"
                  placeholder="Buraya kendi notunu yaz..."
                />
                <div className="kk-doc-footer">
                  <div><span>{wordCount} kelime</span><span>{characterCount} karakter</span><span>Son düzenleme {relativeTime(draft.updatedAt)}</span></div>
                  <div className="kk-doc-template-row">
                  <span>Şablon:</span>
                  {noteTypes.slice(0, 4).map((type) => (
                    <button key={type.id} type="button" onClick={() => applyTemplate(type.id)}>
                      {type.label}
                    </button>
                  ))}
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="kk-notes-empty-state grid place-items-center text-center">
              <div>
                <div className="mx-auto grid h-20 w-20 place-items-center rounded-[1.5rem] bg-gradient-to-br from-indigo-600 to-violet-400 text-white shadow-xl shadow-indigo-300/30"><NotebookPen size={34} /></div>
                <h2 className="mt-5 text-3xl font-black text-slate-900">Henüz notun yok. İlk notunu oluştur.</h2>
                <p className="mx-auto mt-2 max-w-md font-bold leading-7 text-slate-500">Notlarını ders, konu, etiket ve favorilerle düzenli tut. Yazdıkların otomatik kaydedilir.</p>
                <div className="mt-5 flex flex-wrap justify-center gap-3">
                  <PrimaryButton icon={Plus} onClick={() => createNote("summary")}>Konu notu</PrimaryButton>
                  <GhostButton onClick={() => createNote("mistake")}>Yanlış notu</GhostButton>
                  <GhostButton onClick={() => createNote("formula")}>Formül notu</GhostButton>
                </div>
              </div>
            </div>
          )}
        </main>

        <aside className="kk-notes-right space-y-3 2xl:sticky 2xl:top-5 2xl:self-start">
          <SummaryPanelCard title="Derslit Not Yardımcısı" icon={Wand2}>
            <div className="grid gap-2 sm:grid-cols-2 2xl:grid-cols-1">
              {[
                ["tidy", "Notumu toparla"],
                ["short", "Kısa özet çıkar"],
                ["flashcard", "Flashcard yap"],
                ["quiz", "Mini test oluştur"],
                ["simple", "Daha basit anlat"],
              ].map(([kind, label]) => (
                <button key={kind} type="button" onClick={() => buildAiSuggestion(kind)} className="kk-notes-assist-button button-pop">{label}</button>
              ))}
            </div>
          </SummaryPanelCard>

          {aiSuggestion ? (
            <SummaryPanelCard title={aiSuggestion.title} icon={Sparkles}>
              <p className="whitespace-pre-line text-sm font-bold leading-6 text-slate-600">{aiSuggestion.content}</p>
              <div className="mt-3 grid gap-2">
                <PrimaryButton className="w-full" onClick={appendSuggestion}>Mevcut nota ekle</PrimaryButton>
                <GhostButton className="w-full" onClick={saveSuggestionAsNote}>Yeni not olarak kaydet</GhostButton>
              </div>
            </SummaryPanelCard>
          ) : null}

          <SummaryPanelCard title="Not istatistikleri" icon={BarChart3}>
            <div className="grid grid-cols-2 gap-2">
              <CoachMetric label="Toplam" value={notes.length} />
              <CoachMetric label="Favori" value={favoriteCount} />
              <CoachMetric label="Bu hafta" value={weeklyCount} />
              <CoachMetric label="En çok" value={topLesson} />
            </div>
          </SummaryPanelCard>

          <SummaryPanelCard title="Bugünkü öneri" icon={Lightbulb}>
            <p className="font-bold leading-6 text-slate-500">{game.state.wrongs?.length ? `${game.state.wrongs[0].topic} konusunda yanlışın var. Bu konu için kısa bir yanlış notu oluştur.` : "Bugün çalıştığın konudan 5 maddelik kısa tekrar notu çıkar."}</p>
          </SummaryPanelCard>

          <SummaryPanelCard title="Hızlı şablonlar" icon={Filter}>
            <div className="kk-template-chip-grid">
              {noteTypes.map((type) => <button key={type.id} type="button" onClick={() => createNote(type.id)} className="kk-template-chip button-pop">{type.label}</button>)}
            </div>
          </SummaryPanelCard>
        </aside>
      </div>

      {deleteTarget ? (
        <Modal title="Not silinsin mi?" cancelText="Vazgeç" confirmText="Sil" onCancel={() => setDeleteTarget(null)} onConfirm={deleteNote}>
          “{deleteTarget.title || "Başlıksız Not"}” silinecek. Bu işlem geri alınamaz.
        </Modal>
      ) : null}
    </section>
  );
}

function LessonContentBrief({ content, topic }) {
  const keyPoints = content.keyPoints || content.keyRules || [];
  const exampleText = content.exampleBox || content.examples?.[0]?.caseText || "";
  const quickCheck = content.quickCheck || content.quickCheckQuestions?.[0];

  return (
    <section className="kk-lesson-brief mt-6 rounded-[2rem] border border-indigo-100 bg-gradient-to-br from-indigo-50 via-white to-violet-50 p-5 shadow-inner">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
        <div>
          <p className="text-sm font-black text-indigo-600">{content.lesson || "8. sınıf"} · {content.unit || "Konu tekrarı"}</p>
          <h2 className="mt-1 text-2xl font-black text-slate-900">{content.topic || topic.name}</h2>
          <p className="mt-2 font-semibold leading-7 text-slate-600">{content.summary || content.definition || content.intro}</p>
        </div>
        <Link to={`/app/quiz/${topic.id}?count=5&mode=learned`} className="button-pop shrink-0 rounded-2xl bg-indigo-600 px-4 py-3 text-center font-black text-white shadow-lg shadow-indigo-500/20">
          5 soru çöz
        </Link>
      </div>

      {keyPoints.length ? (
        <div className="mt-4 rounded-2xl bg-white/80 p-4 shadow-sm">
          <p className="text-sm font-black text-slate-500">Madde madde özet</p>
          <ul className="mt-3 grid gap-2">
            {keyPoints.map((point) => (
              <li key={point} className="flex gap-2 text-sm font-bold leading-6 text-slate-700">
                <Check size={17} className="mt-1 shrink-0 text-green-600" />
                <span>{point}</span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      <div className="mt-4 grid gap-3 md:grid-cols-2">
        {exampleText ? (
          <div className="rounded-2xl bg-white/82 p-4 shadow-sm">
            <p className="text-sm font-black text-indigo-600">Örnek kutusu</p>
            <p className="mt-2 font-black leading-7 text-slate-900">{exampleText}</p>
          </div>
        ) : null}
        {content.lgsTip || content.lgsTips?.[0] ? (
          <div className="rounded-2xl bg-yellow-50 p-4 shadow-sm">
            <p className="text-sm font-black text-yellow-700">LGS ipucu</p>
            <p className="mt-2 text-sm font-black leading-6 text-yellow-800">{content.lgsTip || content.lgsTips[0]}</p>
          </div>
        ) : null}
        {content.commonMistake || content.commonMistakes?.[0] ? (
          <div className="rounded-2xl bg-rose-50 p-4 shadow-sm">
            <p className="text-sm font-black text-rose-700">Yaygın hata</p>
            <p className="mt-2 text-sm font-black leading-6 text-rose-800">{content.commonMistake || content.commonMistakes[0]}</p>
          </div>
        ) : null}
        {quickCheck ? (
          <div className="rounded-2xl bg-emerald-50 p-4 shadow-sm">
            <p className="text-sm font-black text-emerald-700">Mini kontrol sorusu</p>
            <p className="mt-2 text-sm font-black leading-6 text-emerald-900">{quickCheck.question}</p>
            {quickCheck.answer ? <p className="mt-2 text-xs font-bold leading-5 text-emerald-700">Cevap: {quickCheck.answer}</p> : null}
          </div>
        ) : null}
      </div>
    </section>
  );
}

function SummarySelect({ value, onChange, options, labels = {} }) {
  return (
    <select value={value} onChange={(event) => onChange(event.target.value)} className="rounded-2xl border border-white/70 bg-white/72 px-3 py-3 text-sm font-black text-slate-700 shadow-inner outline-indigo-400 backdrop-blur">
      {options.map((option) => <option key={option} value={option}>{labels[option] || option}</option>)}
    </select>
  );
}

function InlineEditorSelect({ value, onChange, options, labels = {} }) {
  return (
    <select value={value} onChange={(event) => onChange(event.target.value)} className="max-w-full rounded-full border border-slate-100 bg-slate-50 px-3 py-2 text-xs font-black text-slate-600 shadow-sm outline-indigo-400">
      {options.map((option) => <option key={option} value={option}>{labels[option] || option}</option>)}
    </select>
  );
}

function EditorIconButton({ children, label, onClick, disabled = false }) {
  return (
    <button type="button" onClick={onClick} disabled={disabled} title={label} aria-label={label} className="kk-doc-icon-button" >
      {children}
    </button>
  );
}

function ToolbarDivider() {
  return <span className="kk-doc-toolbar-divider" aria-hidden="true" />;
}

function SummaryPanelCard({ title, icon: Icon, children }) {
  return (
    <div className="kk-notes-panel-card">
      <div className="kk-notes-panel-title"><Icon size={18} className="text-indigo-600" /> {title}</div>
      {children}
    </div>
  );
}

export function ShopPage() {
  const game = useGame();
  const [selected, setSelected] = useState(null);
  const [notice, setNotice] = useState(null);
  function buy() {
    const result = game.purchase(selected);
    setSelected(null);
    setNotice(result.reason);
  }
  return (
    <section className="kk-shop-page page-enter">
      <PageTitle title="Mağaza" subtitle="Coinlerini güçlendirme, kalp ve profil eşyalarına harca." action={<div className="premium-card rounded-3xl p-3"><CoinCounter count={game.state.coins} /></div>} />
      <div className="kk-shop-grid grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {shopItems.map((item) => {
          const repeatable = item.id === "heart-pack";
          const bought = !repeatable && game.state.purchasedItems.includes(item.id);
          const visual = shopItemVisuals[item.id] || { icon: Gift, tone: "reward" };
          const ShopIcon = visual.icon;
          return (
            <div key={item.id} className="interactive-card shop-card overflow-hidden rounded-3xl p-5">
              <div className={`kk-shop-icon is-${visual.tone}`} aria-hidden="true"><ShopIcon size={28} strokeWidth={2.35} /></div>
              <h3 className="mt-5 text-xl font-black">{item.name}</h3>
              <p className="mt-1 min-h-10 font-bold text-slate-500">{item.description}</p>
              <button disabled={bought} onClick={() => setSelected(item)} className={`button-pop mt-5 w-full rounded-2xl px-4 py-3 font-black shadow-lg ${bought ? "bg-green-100 text-green-700 shadow-green-300/20" : "gradient-reward text-amber-950 shadow-amber-300/25"}`}>{bought ? "Alındı" : `${item.price} coin`}</button>
            </div>
          );
        })}
      </div>
      {selected ? (
        <Modal title={`${selected.name} satın alınsın mı?`} cancelText="Vazgeç" confirmText="Satın Al" onCancel={() => setSelected(null)} onConfirm={buy}>
          {selected.price} coin harcanacak. {selected.description}
        </Modal>
      ) : null}
      {notice ? <Modal title={notice} onCancel={() => setNotice(null)} confirmText="Tamam">{notice === "Yetersiz coin" ? "Bu ürün için yeterli coinin yok. Bir test çözerek coin kazanabilirsin." : "Mağaza işlemi tamamlandı."}</Modal> : null}
    </section>
  );
}

export function LeaguePage() {
  const game = useGame();
  const navigate = useNavigate();
  const leagueState = useMemo(() => ({
    userId: game.state.userId,
    email: game.state.email,
    username: game.state.username,
    profileLink: game.state.profileLink,
    xp: game.state.xp,
  }), [game.state.userId, game.state.email, game.state.username, game.state.profileLink, game.state.xp]);
  const [players, setPlayers] = useState([]);
  const [leagueMeta, setLeagueMeta] = useState(null);
  const [status, setStatus] = useState("loading");
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    let active = true;
    fetchLeagueState(leagueState, 100)
      .then((payload) => {
        if (!active) return;
        if (!payload?.users) throw new Error(payload?.error || "Lig verisi alınamadı.");
        setLeagueMeta(payload);
        setPlayers(payload.users);
        setStatus("ready");
      })
      .catch((error) => {
        if (!active) return;
        setPlayers([]);
        setStatus("error");
        setErrorMessage(error?.message || "Lig verisi alınamadı.");
      });
    return () => {
      active = false;
    };
  }, [leagueState]);

  const season = leagueMeta?.season || currentLeagueSeason();
  const board = players.map((player, index) => ({
    ...player,
    rank: Number(player.rank || index + 1),
    xp: Number(player.xp || player.weeklyXp || 0),
    weeklyXp: Number(player.weeklyXp || player.xp || 0),
    todayXp: Number(player.todayXp || 0),
    isCurrentUser: Boolean(
      player.id === game.state.userId ||
      player.email === game.state.email ||
      player.username === game.state.username ||
      String(player.profile_link || "").replace("@", "") === String(game.state.profileLink || "").replace("@", "") ||
      String(player.username || "").replace("@", "") === String(game.state.profileLink || "").replace("@", ""),
    ),
  }));
  const currentPlayer = board.find((player) => player.isCurrentUser) || null;
  const leader = board[0] || null;
  const totalXp = board.reduce((sum, player) => sum + Number(player.xp || 0), 0);

  const openProfile = (player) => {
    const profileKey = String(player?.username || player?.id || "").replace("@", "");
    if (profileKey) navigate(`/app/profile/${encodeURIComponent(profileKey)}`);
  };

  return (
    <section className="page-enter mx-auto max-w-6xl space-y-5">
      <div className="overflow-hidden rounded-[2rem] border border-slate-200 bg-white p-5 shadow-sm md:p-7">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-indigo-100 bg-indigo-50 px-3 py-1.5 text-sm font-black text-indigo-700">
              <Trophy size={16} />
              {season.name || season.label || "Haftalık sezon"}
            </div>
            <h1 className="mt-4 text-4xl font-black leading-tight text-slate-900 md:text-5xl">KonuKazan Ligi</h1>
            <p className="mt-3 text-base font-bold leading-7 text-slate-600">
              Sıralama sadece gerçek Supabase kullanıcı kayıtlarından ve testlerden kazanılan XP'den oluşur. Test bittiğinde XP otomatik kaydedilir.
            </p>
          </div>
          <div className="grid grid-cols-3 gap-2 rounded-3xl border border-slate-100 bg-slate-50 p-3">
            <LeagueMetric label="Sen" value={currentPlayer ? `#${currentPlayer.rank}` : "-"} />
            <LeagueMetric label="Kayıt" value={board.length} />
            <LeagueMetric label="Toplam XP" value={totalXp} />
          </div>
        </div>
      </div>

      {status === "loading" ? (
        <div className="rounded-[1.5rem] border border-indigo-100 bg-indigo-50 p-4 text-sm font-black text-indigo-700">
          Lig verisi canlı Supabase'den yükleniyor...
        </div>
      ) : null}
      {status === "error" ? (
        <div className="rounded-[1.5rem] border border-red-100 bg-red-50 p-4 text-sm font-black text-red-700">
          {errorMessage}
        </div>
      ) : null}

      <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
        <div className="overflow-hidden rounded-[2rem] border border-slate-200 bg-white shadow-sm">
          <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
            <div>
              <h2 className="text-2xl font-black text-slate-900">Canlı sıralama</h2>
              <p className="text-sm font-bold text-slate-500">En yüksek XP en üstte görünür.</p>
            </div>
            <button type="button" onClick={() => window.location.reload()} className="rounded-2xl border border-slate-200 bg-white px-4 py-2 text-sm font-black text-slate-700">
              Yenile
            </button>
          </div>

          <div className="divide-y divide-slate-100">
            {board.map((player) => (
              <button
                key={player.id}
                type="button"
                onClick={() => openProfile(player)}
                className={`flex w-full items-center gap-4 px-5 py-4 text-left transition hover:bg-slate-50 ${player.isCurrentUser ? "bg-indigo-50" : "bg-white"}`}
              >
                <div className={`grid h-11 w-11 shrink-0 place-items-center rounded-2xl text-base font-black ${player.rank === 1 ? "bg-amber-100 text-amber-700" : player.rank === 2 ? "bg-slate-200 text-slate-700" : player.rank === 3 ? "bg-orange-100 text-orange-700" : "bg-indigo-50 text-indigo-700"}`}>
                  #{player.rank}
                </div>
                <ProfileAvatar player={player} className="h-12 w-12 text-lg" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-lg font-black text-slate-900">{player.username || player.name}</p>
                  <p className="truncate text-sm font-bold text-slate-500">{player.name} · {player.tierLabel || leagueTierForXp(player.xp).name}</p>
                </div>
                <div className="text-right">
                  <p className="text-xl font-black text-slate-900">{player.xp} XP</p>
                  <p className="text-xs font-black text-indigo-600">Bugün {player.todayXp || 0}</p>
                </div>
              </button>
            ))}
          </div>

          {status === "ready" && !board.length ? (
            <div className="p-8 text-center">
              <h3 className="text-xl font-black text-slate-900">Henüz lig kaydı yok</h3>
              <p className="mt-2 font-bold text-slate-500">Kullanıcılar test çözdükçe burada gerçek XP ile sıralanacak.</p>
            </div>
          ) : null}
        </div>

        <aside className="space-y-4">
          <div className="rounded-[2rem] border border-slate-200 bg-white p-5 shadow-sm">
            <Award className="text-indigo-700" size={28} />
            <h3 className="mt-3 text-2xl font-black text-slate-900">Lider</h3>
            <p className="mt-1 truncate font-bold text-slate-500">{leader?.username || "Henüz yok"}</p>
            <p className="mt-3 text-3xl font-black text-slate-900">{leader?.xp || 0} XP</p>
          </div>
          <div className="rounded-[2rem] border border-slate-200 bg-white p-5 shadow-sm">
            <Medal className="text-amber-600" size={28} />
            <h3 className="mt-3 text-2xl font-black text-slate-900">Senin durumun</h3>
            <p className="mt-2 font-bold text-slate-500">{currentPlayer ? `${currentPlayer.rank}. sıra · ${currentPlayer.xp} XP` : "Test çözünce ligde görüneceksin."}</p>
          </div>
          <div className="rounded-[2rem] border border-slate-200 bg-white p-5 shadow-sm">
            <ShieldCheck className="text-emerald-600" size={28} />
            <h3 className="mt-3 text-2xl font-black text-slate-900">Doğrulama</h3>
            <p className="mt-2 text-sm font-bold leading-6 text-slate-500">Bu sayfa bot veya örnek kayıt üretmez. Sadece Supabase profiles ve test XP kayıtlarını gösterir.</p>
          </div>
        </aside>
      </div>
    </section>
  );
}

function LeagueMetric({ label, value }) {
  return (
    <div className="rounded-2xl bg-white/10 p-3 text-center">
      <p className="text-[11px] font-black uppercase tracking-wide text-slate-300">{label}</p>
      <p className="mt-1 text-xl font-black text-white">{value}</p>
    </div>
  );
}

function currentLeagueSeason(date = new Date()) {
  const day = date.getDay();
  const mondayOffset = (day + 6) % 7;
  const start = new Date(date);
  start.setHours(0, 0, 0, 0);
  start.setDate(start.getDate() - mondayOffset);
  const end = new Date(start);
  end.setDate(start.getDate() + 7);
  const diffMs = Math.max(0, end.getTime() - date.getTime());
  const days = Math.floor(diffMs / 86400000);
  const hours = Math.floor((diffMs % 86400000) / 3600000);
  return {
    label: `${start.toLocaleDateString("tr-TR", { day: "2-digit", month: "short" })} sezonu`,
    remaining: `${days}g ${hours}s`,
  };
}

function leagueTierForXp(xp = 0) {
  const value = Number(xp) || 0;
  if (value >= 2400) return { name: "Elmas Lig", color: "cyan" };
  if (value >= 1200) return { name: "Altın Lig", color: "amber" };
  if (value >= 500) return { name: "Gümüş Lig", color: "slate" };
  return { name: "Bronz Lig", color: "orange" };
}

function ProfileAvatar({ player, className = "" }) {
  const [broken, setBroken] = useState(false);
  const rawAvatarUrl = String(player.avatarUrl || "").trim();
  const frameClass = player.profileFrame === "diamond" ? "kk-diamond-frame" : "";
  const normalizedAvatarUrl = rawAvatarUrl.toLowerCase();
  const isOldBrandAvatar =
    normalizedAvatarUrl.includes("/images/konukazan-profile") ||
    normalizedAvatarUrl.includes("/images/konukazan-coach-profile") ||
    normalizedAvatarUrl.includes("/brand/konukazan-icon") ||
    normalizedAvatarUrl.includes("/icons/png/app/main-icon") ||
    normalizedAvatarUrl.includes("/icons/svg/konukazan-") ||
    normalizedAvatarUrl.includes("profile-placeholder") ||
    normalizedAvatarUrl.includes("default-profile") ||
    normalizedAvatarUrl.includes("gravatar.com/avatar") ||
    normalizedAvatarUrl.includes("ui-avatars.com") ||
    normalizedAvatarUrl.includes("dicebear") ||
    normalizedAvatarUrl.includes("avatar.vercel") ||
    normalizedAvatarUrl.includes("initial") ||
    normalizedAvatarUrl.includes("img.clerk.com") ||
    normalizedAvatarUrl.includes("images.clerk.dev");
  const avatarUrl = rawAvatarUrl && !isOldBrandAvatar ? rawAvatarUrl : "";
  if (avatarUrl && !broken) {
    return (
      <img
        src={avatarUrl}
        alt={`${player.username || player.name} profil fotoğrafı`}
        className={`shrink-0 rounded-full border-4 border-white object-cover shadow-lg shadow-indigo-950/15 ring-2 ring-indigo-200/70 ${frameClass} ${className}`}
        onError={() => setBroken(true)}
      />
    );
  }
  return (
    <div className={`grid shrink-0 place-items-center overflow-hidden rounded-full border-2 border-white bg-white shadow-md shadow-indigo-950/10 ring-1 ring-indigo-100/80 ${frameClass} ${className}`}>
      <DefaultProfileIcon />
    </div>
  );
}

export function PublicProfilePage() {
  const game = useGame();
  const navigate = useNavigate();
  const { username = "" } = useParams();
  const profileKey = String(username || "").replace("@", "");
  const [profileState, setProfileState] = useState({ key: "", profile: null, error: "" });
  const viewerUsername = String(game.state.username || game.state.profileLink || "").replace("@", "");

  useEffect(() => {
    let active = true;
    fetchPublicProfile(profileKey, game.state)
      .then((result) => {
        if (!active) return;
        setProfileState({ key: profileKey, profile: result, error: result ? "" : "Profil bulunamadı." });
      })
      .catch(() => {
        if (active) setProfileState({ key: profileKey, profile: null, error: "Profil bilgisi yüklenemedi." });
      });
    return () => {
      active = false;
    };
  }, [profileKey, game.state]);

  const loading = profileState.key !== profileKey;
  const profile = profileState.profile;
  const error = profileState.error;
  const isOwnProfile = profile && (
    profile.username === viewerUsername ||
    profile.id === game.state.userId ||
    profile.email === game.state.email
  );
  const displayName = profile?.name || profile?.display_name || profile?.username || "KonuKazan öğrencisi";
  const profileLink = profile?.username ? `@${profile.username}` : `@${profileKey || "ogrenci"}`;
  const emailValue = isOwnProfile ? (game.state.email || "E-posta senkronize ediliyor") : "Gizli";
  const joinedAt = formatProfileDate(profile?.created_at || profile?.updated_at);

  if (loading) {
    return (
      <section className="page-enter grid min-h-[420px] place-items-center">
        <div className="premium-card rounded-[2rem] p-6 text-center">
          <div className="mx-auto h-12 w-12 animate-spin rounded-full border-4 border-indigo-100 border-t-indigo-600" />
          <p className="mt-4 text-lg font-black text-slate-900">Profil yükleniyor</p>
        </div>
      </section>
    );
  }

  if (error && !profile) {
    return (
      <section className="page-enter grid min-h-[420px] place-items-center">
        <div className="premium-card max-w-xl rounded-[2rem] p-6 text-center">
          <UserRound className="mx-auto text-indigo-600" size={42} />
          <h1 className="mt-4 text-3xl font-black text-slate-900">{error}</h1>
          <p className="mt-2 font-bold text-slate-500">Kendi profil sayfana dönerek devam edebilirsin.</p>
          <GhostButton onClick={() => navigate("/app/profile")} className="mt-5">Profile dön</GhostButton>
        </div>
      </section>
    );
  }

  return (
    <section className="page-enter space-y-5">
      <div className="premium-card overflow-hidden rounded-[2.4rem] p-0">
        <div className="hero-shine relative min-h-44 bg-gradient-to-br from-slate-950 via-indigo-700 to-violet-700 p-5 text-white md:p-8">
          <div className="relative z-10 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
            <div className="flex items-end gap-4">
              <ProfileAvatar player={profile} className="h-24 w-24 text-3xl" />
              <div className="min-w-0 pb-2">
                <p className="inline-flex rounded-full border border-white/20 bg-white/14 px-3 py-1 text-xs font-black text-violet-100 backdrop-blur">Öğrenci profili</p>
                <h1 className="mt-3 break-words text-4xl font-black leading-tight md:text-5xl">{displayName}</h1>
                <p className="mt-1 font-black text-white/78">{profileLink}</p>
              </div>
            </div>
            <GhostButton onClick={() => navigate("/app/profile")} className="bg-white text-indigo-700 hover:bg-white">Kendi profilim</GhostButton>
          </div>
        </div>
        <div className="grid gap-5 p-5 md:p-8 lg:grid-cols-[minmax(0,1fr)_22rem]">
          <div>
            <p className="max-w-3xl text-lg font-bold leading-8 text-slate-600">
              {isOwnProfile ? "Bu senin herkese açık öğrenci profilin. Gmail sadece kendi profilinde görünür." : "Bu kullanıcının herkese açık öğrenci profili."}
            </p>
            <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              <ProfileInfo icon={Mail} label="E-posta" value={emailValue} truncate />
              <ProfileInfo icon={ShieldCheck} label="Rol" value={profile?.role === "admin" ? "Admin" : "Öğrenci"} />
              <ProfileInfo icon={UserRound} label="Hesap tarihi" value={joinedAt || "Kayıt senkronize"} />
              <ProfileInfo icon={Flame} label="Seri" value={`${profile?.streak || 0} gün`} />
            </div>
          </div>
          <div className="rounded-[2rem] border border-white/70 bg-white/70 p-4 shadow-inner backdrop-blur">
            <p className="font-black text-slate-500">Profil özeti</p>
            <div className="mt-3 grid grid-cols-2 gap-3">
              {[
                ["XP", profile?.xp || 0],
                ["Seviye", profile?.level || 1],
                ["Seri", `${profile?.streak || 0} gün`],
                ["Rozet", profile?.badge || "Bronz"],
              ].map(([label, value]) => (
                <div key={label} className="rounded-3xl bg-white/75 p-4 text-center shadow-sm">
                  <p className="text-2xl font-black text-slate-900">{value}</p>
                  <p className="text-xs font-black text-slate-400">{label}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export function ProfilePage() {
  const game = useGame();
  const navigate = useNavigate();
  const plan = usePlan(game.state);
  const [edit, setEdit] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [form, setForm] = useState({
    displayName: game.state.name || "",
    username: (game.state.username || game.state.profileLink || "").replace("@", ""),
    bio: game.state.bio || "",
    city: game.state.city || "",
    district: game.state.district || "",
  });
  const districtOptions = useMemo(
    () => turkeyLocations.find((item) => item.name === form.city)?.districts || [],
    [form.city],
  );
  const totalWrong = Math.max(0, (game.state.solvedQuestions || 0) - (game.state.correctAnswers || 0));
  const providerLabel = game.state.authProvider === "google" ? "Google" : game.state.authProvider === "clerk" ? "Clerk / Google" : game.state.authProvider === "email" ? "Email" : game.state.email?.includes("@") ? "Email" : "Senkron bekliyor";
  const profileName = studentDisplayName(game.state);
  const weakTopic = analyzeUserWeakness(game.state).find((item) => item.mastery < 80)?.topic || "Henüz belirgin zayıf konu yok";
  const masteryItems = Object.values(game.state.topicMastery || {}).filter((item) => item.grade === game.state.grade);
  const bestLesson = masteryItems.length
    ? masteryItems.sort((a, b) => (b.mastery || 0) - (a.mastery || 0))[0]?.lesson || "Başlangıç"
    : game.state.solvedQuestions ? "Karma çalışma" : "Henüz veri yok";
  const createdDate = formatProfileDate(game.state.createdAt);
  const examStats = game.state.examStats || {};
  const unlocked = (badge) => badge.id === "xp-1000" ? game.state.xp >= 1000 : badge.id === "streak-7" ? game.state.streak >= 7 : badge.id === "first-quest" ? game.state.dailyCompleted > 0 : badge.id === "turkce-starter";

  async function saveProfileChanges() {
    setMessage("");
    const username = normalizeUsername(form.username);
    const displayName = form.displayName.trim();
    const validation =
      validateSafeName(displayName, "Görünen ad") ||
      validateUsername(username);
    if (validation) {
      setMessage(validation);
      return;
    }
    setSaving(true);
    try {
      if (game.state.userId?.startsWith("demo-") || game.state.userId?.startsWith("local-") || !game.state.userId) {
        game.update({
          name: displayName,
          username,
          profileLink: `@${username}`,
          bio: form.bio,
          city: form.city,
          district: form.district,
          selectedTheme: "gunduz",
          theme: "light",
        });
      } else {
        const result = await updateProfileFields(game.state, {
          displayName,
          username,
          bio: form.bio,
          city: form.city,
          district: form.district,
          theme: "light",
        });
        const updated = result.data?.[0] || {};
        game.update({
          name: updated.display_name || updated.name || displayName,
          username: updated.username || username,
          profileLink: updated.profile_link || `@${username}`,
          bio: updated.bio || form.bio,
          city: updated.city || form.city,
          district: updated.district || form.district,
          selectedTheme: "gunduz",
          theme: "light",
        });
      }
      setMessage("Profil güncellendi.");
      setEdit(false);
    } catch (error) {
      setMessage(usernameErrorFromBackend(error?.data) || String(error?.message || "Profil güncellenemedi."));
    } finally {
      setSaving(false);
    }
  }

  async function logout() {
    await clearAuthSession();
    navigate("/login", { replace: true });
  }

  return (
    <section className="page-enter space-y-5">
      <div className="premium-card overflow-hidden rounded-[2.4rem] p-0">
        <div className="hero-shine relative min-h-48 bg-gradient-to-br from-slate-950 via-indigo-700 to-violet-700 p-5 text-white md:p-8">
          <div className="absolute -right-12 -top-12 h-44 w-44 rounded-full bg-violet-300/25 blur-3xl" />
          <div className="relative z-10 flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
            <div className="flex items-end gap-4">
              <ProfilePhoto game={game} size="lg" editable className="border-violet-100" />
              <div className="pb-2">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="inline-flex rounded-full border border-white/20 bg-white/14 px-3 py-1 text-xs font-black text-violet-100 backdrop-blur">Gerçek kullanıcı profili</p>
                  <PremiumBadge user={game.state} compact />
                </div>
                <h1 className="mt-3 text-4xl font-black leading-tight md:text-5xl">{profileName}</h1>
                <p className="mt-1 font-black text-white/78">{game.state.profileLink || `@${game.state.username || "ogrenci"}`}</p>
              </div>
            </div>
            <div className="flex flex-wrap gap-3">
              <GhostButton onClick={() => setEdit(true)} className="bg-white text-indigo-700 hover:bg-white">Profili düzenle</GhostButton>
              <button onClick={logout} className="button-pop inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl border border-white/18 bg-white/12 px-5 font-black text-white backdrop-blur hover:bg-white/20">
                <LogOut size={18} /> Çıkış yap
              </button>
            </div>
          </div>
        </div>
        <div className="grid gap-5 p-5 md:p-8 lg:grid-cols-[minmax(0,1fr)_23rem]">
          <div>
            <p className="max-w-3xl text-lg font-bold leading-8 text-slate-600">{game.state.bio || "Profil açıklaması henüz eklenmedi."}</p>
            <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              <ProfileInfo icon={Mail} label="E-posta" value={game.state.email || "E-posta senkronize ediliyor"} truncate />
              <ProfileInfo icon={ShieldCheck} label="Giriş yöntemi" value={providerLabel} />
              <ProfileInfo icon={UserRound} label="Konum" value={game.state.city && game.state.district ? `${game.state.district}, ${game.state.city}` : "İl ve ilçe seçilmedi"} />
              <ProfileInfo icon={UserRound} label="Hesap tarihi" value={createdDate || "İlk girişte oluşturulur"} hint={!createdDate ? "Örnek: 01/01/2026" : "İlk girişte oluşturuldu"} />
              <ProfileInfo icon={Flame} label="En uzun seri" value={`${game.state.longestStreak || 0} gün`} />
            </div>
          </div>
          <div className="space-y-4">
            <PlanStatusCard game={game} variant="profile" />
            <div className="rounded-[2rem] border border-white/70 bg-white/70 p-4 shadow-inner backdrop-blur">
              <p className="font-black text-slate-500">Hesap özeti</p>
              <div className="mt-3 grid grid-cols-2 gap-3">
                {[
                  ["XP", game.state.xp],
                  ["Coin", game.state.coins],
                  ["Kalp", game.state.hearts],
                  ["Seri", `${game.state.streak || 0} gün`],
                ].map(([label, value]) => (
                  <div key={label} className="rounded-3xl bg-white/75 p-4 text-center shadow-sm">
                    <p className="text-2xl font-black text-slate-900">{value}</p>
                    <p className="text-xs font-black text-slate-400">{label}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="grid gap-3 md:grid-cols-4 xl:grid-cols-6">
        {[
          ["Çözülen test", game.state.totalTests || 0],
          ["Çözülen soru", game.state.solvedQuestions || 0],
          ["Doğru", game.state.correctAnswers || 0],
          ["Yanlış", totalWrong],
          ["Doğru oranı", `%${game.accuracy}`],
          ["Tamamlanan konu", game.state.completedTopics.length],
        ].map(([label, value]) => (
          <div key={label} className="button-pop premium-card rounded-3xl p-5">
            <p className="font-bold text-slate-500">{label}</p>
            <p className="mt-2 text-2xl font-black text-slate-900">{value}</p>
          </div>
        ))}
      </div>

      <div className="premium-card rounded-[2rem] p-5">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-2xl font-black text-slate-900">Deneme profili</h2>
            <p className="mt-1 font-bold text-slate-500">Haftalık LGS denemelerinden gelen kişisel özet.</p>
          </div>
          <GhostButton onClick={() => navigate("/app/exams")}>Sınavlara git</GhostButton>
        </div>
        <div className="mt-4 grid gap-3 md:grid-cols-5">
          <ReportMetric label="En yüksek puan" value={examStats.bestScore || "-"} />
          <ReportMetric label="Son puan" value={examStats.lastScore || "-"} />
          <ReportMetric label="Ortalama puan" value={examStats.averageScore || "-"} />
          <ReportMetric label="En iyi sıra" value={examStats.bestRank || "Geçici"} />
          <ReportMetric label="Çözülen deneme" value={examStats.completedCount || 0} />
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="premium-card rounded-[2rem] p-5">
          <h2 className="text-2xl font-black">Rozet vitrini</h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {badges.map((badge) => <BadgeCard key={badge.id} badge={badge} unlocked={unlocked(badge)} />)}
            {plan.isPlus ? PLUS_BADGES.map((badge) => <PlusBadgeCard key={badge} badge={badge} />) : null}
          </div>
        </div>
        <div className="space-y-4">
          <div className="rounded-3xl bg-gradient-to-br from-green-50 to-emerald-100 p-5 shadow-lg shadow-green-300/20"><p className="font-bold text-green-700">En güçlü ders</p><p className="mt-2 text-2xl font-black">{bestLesson}</p></div>
          <div className="rounded-3xl bg-gradient-to-br from-orange-50 to-amber-100 p-5 shadow-lg shadow-orange-300/20"><p className="font-bold text-orange-700">Zayıf konu</p><p className="mt-2 text-2xl font-black">{weakTopic}</p></div>
          <div className="premium-card rounded-3xl p-5">
            <h3 className="text-xl font-black">Haftalık performans</h3>
            <div className="mt-4 flex h-36 items-end gap-2">
              {(game.state.weeklyActivity || [0, 0, 0, 0, 0, 0, 0]).map((value, index) => {
                const max = Math.max(1, ...(game.state.weeklyActivity || [0]));
                return (
                  <div key={index} className="flex h-full flex-1 flex-col items-center justify-end gap-2">
                    <div className="w-full rounded-t-2xl bg-gradient-to-t from-indigo-600 to-violet-300 shadow-sm shadow-indigo-300/25" style={{ height: `${Math.max(12, (value / max) * 86)}%` }} />
                    <span className="text-[10px] font-black text-slate-500"> {["Pzt", "Sal", "Çar", "Per", "Cum", "Cmt", "Paz"][index]}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {edit ? (
        <Modal title="Profili düzenle" cancelText="Vazgeç" confirmText={saving ? "Kaydediliyor..." : "Kaydet"} onCancel={() => setEdit(false)} onConfirm={saveProfileChanges}>
          <div className="space-y-3">
            <ProfilePhoto game={game} size="md" editable />
            <input value={form.displayName} onChange={(event) => setForm({ ...form, displayName: event.target.value })} className="w-full rounded-2xl border-2 border-slate-100 p-4 font-bold outline-indigo-400" placeholder="Görünen ad" />
            <input value={form.username} maxLength={10} onChange={(event) => setForm({ ...form, username: event.target.value })} className="w-full rounded-2xl border-2 border-slate-100 p-4 font-bold outline-indigo-400" placeholder="kullanici_adi" />
            <div className="grid gap-3 sm:grid-cols-2">
              <select value={form.city} onChange={(event) => setForm({ ...form, city: event.target.value, district: "" })} className="w-full rounded-2xl border-2 border-slate-100 p-4 font-bold outline-indigo-400">
                <option value="">İl seç</option>
                {turkeyLocations.map((item) => <option key={item.name} value={item.name}>{item.name}</option>)}
              </select>
              <select value={form.district} onChange={(event) => setForm({ ...form, district: event.target.value })} disabled={!form.city} className="w-full rounded-2xl border-2 border-slate-100 p-4 font-bold outline-indigo-400 disabled:cursor-not-allowed disabled:opacity-60">
                <option value="">{form.city ? "İlçe seç" : "Önce il seç"}</option>
                {districtOptions.map((item) => <option key={item} value={item}>{item}</option>)}
              </select>
            </div>
            <textarea value={form.bio} onChange={(event) => setForm({ ...form, bio: event.target.value })} className="min-h-28 w-full rounded-2xl border-2 border-slate-100 p-4 font-bold outline-indigo-400" placeholder="Kısa profil açıklaması" />
            <p className="text-sm font-bold text-slate-500">E-posta auth sistemi üzerinden yönetilir, buradan değiştirilemez.</p>
            {message ? <p className={`rounded-2xl p-3 text-sm font-black ${message.includes("güncellendi") ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-700"}`}>{message}</p> : null}
          </div>
        </Modal>
      ) : null}
    </section>
  );
}

function ProfileInfo({ icon: Icon, label, value, hint = "", truncate = false }) {
  return (
    <div className="min-w-0 rounded-3xl border border-white/70 bg-white/70 p-4 shadow-sm backdrop-blur">
      <Icon className="text-indigo-600" size={20} />
      <p className="mt-3 text-xs font-black uppercase tracking-wide text-slate-400">{label}</p>
      <p title={String(value)} className={`mt-1 font-black text-slate-900 ${truncate ? "truncate whitespace-nowrap" : "break-words"}`}>{value}</p>
      {hint ? <p className="mt-1 text-xs font-bold text-slate-400">{hint}</p> : null}
    </div>
  );
}

export function StatsPage() {
  const game = useGame();
  const lessonCounts = subjects.map((subject) => {
    const count = allQuestions.filter((question) => question.grade === game.state.grade && question.lesson === subject.name).length;
    const wrongCount = game.state.wrongs.filter((wrong) => wrong.lesson === subject.name && !wrong.fixed).length;
    const masteryItems = Object.values(game.state.topicMastery || {}).filter((item) => item.grade === game.state.grade && item.lesson === subject.name);
    const answered = masteryItems.reduce((sum, item) => sum + (item.answered || 0), 0);
    const correct = masteryItems.reduce((sum, item) => sum + (item.correct || 0), 0);
    const success = answered ? Math.round((correct / answered) * 100) : Math.max(0, 100 - wrongCount * 12);
    return { ...subject, count, wrongCount, answered, success };
  });
  const bestLesson = lessonCounts.reduce((best, item) => (item.success > best.success ? item : best), lessonCounts[0]);
  const weakTopic = analyzeUserWeakness(game.state).find((item) => item.mastery < 80)?.topic || "Henüz belirgin zayıf konu yok";
  const masteryCards = Object.values(game.state.topicMastery || {})
    .filter((item) => item.grade === game.state.grade)
    .sort((a, b) => a.mastery - b.mastery)
    .slice(0, 6);
  const weeklyActivity = game.state.weeklyActivity || [0, 0, 0, 0, 0, 0, 0];
  const weeklyMax = Math.max(1, ...weeklyActivity);
  const weeklyLabels = ["Pzt", "Sal", "Çar", "Per", "Cum", "Cmt", "Paz"];
  const weeklyTotal = weeklyActivity.reduce((sum, value) => sum + value, 0);
  const examResults = game.state.examResults || [];
  const latestExamScore = Number(examResults[0]?.scoreEstimated || game.state.examStats?.lastScore || 0);
  const examReadiness = latestExamScore ? Math.round((latestExamScore / 500) * 100) : 0;
  const combinedReadiness = Math.round((calculateReadinessScore(game.state) * 0.72) + (examReadiness * 0.28));
  return (
    <section className="page-enter kk-stats-page">
      <PageTitle title="İstatistik" subtitle="Haftalık gelişimini, doğru oranını ve soru bankası durumunu tek ekranda takip et." />
      <div className="grid gap-4 md:grid-cols-4">
        {[
          ["Çözülen soru", game.state.solvedQuestions],
          ["Doğru oranı", `%${game.accuracy}`],
          ["En iyi ders", bestLesson.name],
          ["LGS hazır olma", `%${combinedReadiness}`],
        ].map(([label, value]) => (
          <div key={label} className="premium-card rounded-3xl p-5">
            <p className="font-bold text-slate-500">{label}</p>
            <p className="mt-2 text-2xl font-black text-slate-900">{value}</p>
          </div>
        ))}
      </div>
      <div className="mt-5 premium-card rounded-[2rem] p-5">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-2xl font-black">Deneme performansı</h2>
            <p className="mt-1 font-semibold text-slate-500">LGS hazır olma yüzdesine son deneme puanı da dahil edilir.</p>
          </div>
          <span className="status-pill text-indigo-700">Deneme katkısı %{examReadiness}</span>
        </div>
        <div className="mt-4 grid gap-3 md:grid-cols-5">
          {(examResults.length ? examResults.slice(0, 5).reverse() : [{ examTitle: "Henüz deneme yok", scoreEstimated: 0, totalNet: 0 }]).map((item, index) => {
            const score = Number(item.scoreEstimated || 0);
            const height = Math.max(8, Math.round((score / 500) * 100));
            return (
              <div key={`${item.examId || index}-stats`} className="rounded-3xl border border-white/70 bg-white/70 p-4 shadow-inner">
                <div className="flex h-36 items-end rounded-2xl bg-slate-100 p-2">
                  <div className="w-full rounded-2xl bg-gradient-to-t from-indigo-700 via-violet-500 to-emerald-300" style={{ height: `${height}%` }} />
                </div>
                <p className="mt-3 font-black text-slate-900">{score || "-"}</p>
                <p className="text-sm font-bold text-slate-500">{item.totalNet || 0} net</p>
              </div>
            );
          })}
        </div>
      </div>
      <div className="mt-5 premium-card rounded-[2rem] p-5">
        <div className="flex flex-col justify-between gap-3 md:flex-row md:items-center">
          <div>
            <h2 className="text-2xl font-black">Konu ustalık haritası</h2>
            <p className="mt-1 font-semibold text-slate-500">KonuKazan seni burada geçirecek: hangi konunun düştüğünü anında yakalayıp tekrar planına alıyoruz.</p>
          </div>
          <span className="status-pill text-indigo-700">{game.state.grade}</span>
        </div>
        <div className="mt-4 grid gap-3 md:grid-cols-3">
          {(masteryCards.length ? masteryCards : [{ topic: "İlk testi çöz", lesson: "Başlangıç", mastery: 0, answered: 0 }]).map((item) => (
            <div key={`${item.lesson}-${item.topic}`} className="rounded-3xl border border-white/70 bg-white/70 p-4 shadow-inner backdrop-blur">
              <div className="flex justify-between gap-3">
                <div>
                  <p className="text-sm font-black text-slate-400">{item.lesson}</p>
                  <h3 className="font-black text-slate-900">{item.topic}</h3>
                </div>
                <p className="text-xl font-black text-indigo-600">%{item.mastery}</p>
              </div>
              <div className="mt-3 h-3 overflow-hidden rounded-full bg-slate-100">
                <div className="h-full rounded-full bg-gradient-to-r from-orange-400 via-violet-400 to-green-400" style={{ width: `${item.mastery}%` }} />
              </div>
              <p className="mt-2 text-xs font-bold text-slate-500">{item.answered || 0} soru verisine göre</p>
            </div>
          ))}
        </div>
      </div>
      <div className="mt-5 grid gap-5 lg:grid-cols-[1fr_360px]">
        <div className="kk-stats-weekly-panel level-map-panel rounded-[2rem] p-5">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
            <div>
              <h2 className="text-2xl font-black">Haftalık gelişim</h2>
              <p className="mt-1 text-sm font-bold text-slate-500 dark:text-slate-300">Günlere göre tamamlanan görev tablosu.</p>
            </div>
            <span className="w-fit rounded-full bg-indigo-50 px-4 py-2 text-sm font-black text-indigo-700 ring-1 ring-indigo-100 dark:bg-indigo-500/15 dark:text-indigo-200 dark:ring-indigo-400/20">
              Toplam {weeklyTotal} görev
            </span>
          </div>
          <div className="kk-stats-weekly-surface mt-5 rounded-[1.5rem] border border-white/70 bg-white/60 p-4 shadow-inner shadow-slate-200/50 backdrop-blur dark:border-white/10 dark:bg-indigo-900/35 dark:shadow-none">
            <div className="kk-stats-weekly-chart relative h-56 overflow-hidden rounded-2xl bg-gradient-to-b from-slate-50 to-white px-3 pb-8 pt-8 ring-1 ring-slate-100 dark:from-slate-900/70 dark:to-slate-950/70 dark:ring-white/10">
              <div className="pointer-events-none absolute inset-x-3 top-8 bottom-8 grid grid-rows-4">
                {[0, 1, 2, 3].map((line) => (
                  <div key={line} className="border-t border-slate-200/80 dark:border-white/10" />
                ))}
              </div>
              <div className="relative z-10 flex h-full items-end gap-3">
                {weeklyActivity.map((value, index) => {
                  const percent = Math.round((value / weeklyMax) * 100);
                  const height = value > 0 ? Math.max(18, percent) : 6;
                  return (
                    <div key={weeklyLabels[index]} className="flex h-full flex-1 flex-col items-center justify-end gap-2">
                      <span className="kk-stats-weekly-value rounded-full bg-white/90 px-2 py-1 text-[11px] font-black text-slate-700 shadow-sm ring-1 ring-slate-100 dark:bg-slate-800 dark:text-slate-100 dark:ring-white/10">
                        {value}
                      </span>
                      <div className="flex h-[150px] w-full items-end">
                        <div
                          className={`w-full rounded-t-2xl transition-all duration-500 ${
                            value > 0
                              ? "bg-gradient-to-t from-indigo-600 via-violet-500 to-violet-300 shadow-lg shadow-indigo-300/25"
                              : "bg-slate-200 dark:bg-slate-700"
                          }`}
                          style={{ height: `${height}%` }}
                          aria-label={`${weeklyLabels[index]} ${value} görev`}
                        />
                      </div>
                      <span className="kk-stats-weekly-day text-xs font-black text-slate-600 dark:text-slate-300">{weeklyLabels[index]}</span>
                    </div>
                  );
                })}
              </div>
            </div>
            <div className="kk-stats-weekly-table mt-4 overflow-hidden rounded-2xl border border-slate-100 bg-white/75 dark:border-white/10 dark:bg-indigo-900/35">
              <div className="grid grid-cols-7 divide-x divide-slate-100 dark:divide-white/10">
                {weeklyActivity.map((value, index) => (
                  <div key={`${weeklyLabels[index]}-table`} className="px-2 py-3 text-center">
                    <p className="text-[11px] font-black uppercase tracking-wide text-slate-400 dark:text-slate-500">{weeklyLabels[index]}</p>
                    <p className="mt-1 text-sm font-black text-slate-900 dark:text-slate-100">{value} görev</p>
                    <p className="mt-0.5 text-[11px] font-bold text-slate-500 dark:text-slate-400">%{Math.round((value / weeklyMax) * 100)}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
        <div className="space-y-4">
          <div className="game-hero rounded-[2rem] p-5 text-white">
            <h3 className="relative z-10 text-xl font-black">KonuKazan koçu</h3>
            <p className="relative z-10 mt-2 font-bold text-white/80">{game.state.mascotMessage}</p>
          </div>
          <div className="premium-card rounded-[2rem] p-5">
            <h3 className="text-xl font-black">En zayıf konu</h3>
            <p className="mt-2 text-2xl font-black text-orange-600">{weakTopic}</p>
            <p className="mt-2 font-semibold text-slate-500">Bu konu için benzer soru çözerek hızlı toparlama yapabilirsin.</p>
          </div>
        </div>
      </div>
      <div className="mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-5">
        {lessonCounts.map((lesson) => (
          <div key={lesson.id} className="test-card rounded-3xl p-5">
            <h3 className="text-xl font-black">{lesson.name}</h3>
            <p className="mt-2 font-bold text-slate-500">{lesson.answered} çözülen · %{lesson.success} başarı · {lesson.wrongCount} açık yanlış</p>
            <div className="mt-4 h-3 overflow-hidden rounded-full bg-slate-100">
              <div className="h-full rounded-full bg-gradient-to-r from-green-400 to-violet-400" style={{ width: `${lesson.success}%` }} />
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

export function ReportsPage() {
  const game = useGame();
  const navigate = useNavigate();
  const readiness = calculateReadinessScore(game.state);
  const reportDate = new Intl.DateTimeFormat("tr-TR", { dateStyle: "long" }).format(new Date());
  const reportStudentName = studentDisplayName(game.state);
  const route = buildDailyLearningRoute(game.state);
  const weakTopics = analyzeUserWeakness(game.state).filter((item) => item.mastery < 80 || item.success < 80).slice(0, 5);
  const strongTopics = Object.values(game.state.topicMastery || {})
    .filter((item) => item.grade === game.state.grade && item.mastery >= 80)
    .sort((a, b) => b.mastery - a.mastery)
    .slice(0, 4);
  const lessonReports = subjects.map((subject) => {
    const masteryItems = Object.values(game.state.topicMastery || {}).filter((item) => item.grade === game.state.grade && item.lesson === subject.name);
    const answered = masteryItems.reduce((sum, item) => sum + (item.answered || 0), 0);
    const correct = masteryItems.reduce((sum, item) => sum + (item.correct || 0), 0);
    const wrongCount = (game.state.wrongs || []).filter((wrong) => wrong.lesson === subject.name && !wrong.fixed).length;
    const success = answered ? Math.round((correct / answered) * 100) : Math.max(0, 100 - wrongCount * 12);
    const maxNet = ["Türkçe", "Matematik", "Fen Bilimleri"].includes(subject.name) ? 20 : 10;
    const estimatedNet = Number(Math.max(0, Math.min(maxNet, (success / 100) * maxNet - wrongCount * 0.25)).toFixed(1));
    return { ...subject, answered, correct, wrongCount, success, estimatedNet, maxNet };
  });
  const totalEstimatedNet = Number(lessonReports.reduce((sum, item) => sum + item.estimatedNet, 0).toFixed(1));
  const openWrongs = (game.state.wrongs || []).filter((wrong) => !wrong.fixed).length;
  const weeklyActivity = game.state.weeklyActivity || [0, 0, 0, 0, 0, 0, 0];
  const weeklyTotal = weeklyActivity.reduce((sum, value) => sum + value, 0);
  const examTrend = (game.state.examResults?.length ? game.state.examResults : trialHistory).slice(-5);
  const latestWeeklyExam = game.state.examResults?.[0] || game.state.lastExamResult;
  const examStats = game.state.examStats || {};
  const highestNet = Math.max(1, ...examTrend.map((item) => Number(item.net || item.score || 0)));
  const focusTopicName = route.focusTopic?.name || weakTopics[0]?.topic || "Kişisel tekrar";
  const focusTopicId = route.focusTopic?.id || weakTopics[0]?.topicId || topics[0].id;
  const reportActions = [
    { label: "Konu anlatımına git", action: () => navigate(route.nextAction || "/app/path") },
    { label: "Derslit'e sor", action: () => navigate(`/app/coach?topic=${encodeURIComponent(focusTopicName)}`) },
    { label: "Yanlış avı çöz", action: () => navigate("/app/wrongs") },
  ];

  return (
    <section className="page-enter kk-report-print-root space-y-5">
      <PageTitle title="Raporlar" subtitle="Hazırlık durumunu, deneme eğilimini ve tekrar planını tek raporda gör." />
      <div className="kk-print-report-heading hidden rounded-3xl border border-slate-200 bg-white p-5">
        <p className="text-sm font-black uppercase tracking-wide text-indigo-700">KonuKazan Öğrenci Raporu</p>
        <h1 className="mt-2 text-3xl font-black text-slate-900">{reportStudentName}</h1>
        <p className="mt-1 font-bold text-slate-600">{reportDate} · {game.state.grade || "8. sınıf"} · Hazırlık %{readiness}</p>
      </div>
      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="kk-reports-hero relative overflow-hidden rounded-[2.25rem] bg-gradient-to-br from-slate-950 via-indigo-900 to-violet-600 p-6 text-white shadow-2xl shadow-indigo-950/20">
          <div className="absolute -right-16 -top-20 h-56 w-56 rounded-full bg-violet-300/18 blur-3xl" />
          <div className="relative z-10 grid gap-6 md:grid-cols-[1fr_13rem] md:items-center">
            <div>
              <p className="kk-reports-kicker inline-flex rounded-full border border-white/18 bg-white/12 px-4 py-2 text-sm font-black">Canlı çalışma raporu</p>
              <h1 className="mt-4 text-4xl font-black leading-tight md:text-5xl">%{readiness} hazırlık</h1>
              <p className="mt-3 max-w-2xl font-bold leading-7 text-white/80">Bugünkü hedef: {focusTopicName}. Önce kısa tekrar, sonra kişisel test ve açık yanlış kapatma.</p>
              <div className="mt-5 flex flex-wrap gap-2">
                {reportActions.map((item) => (
                  <button key={item.label} type="button" onClick={item.action} className="button-pop rounded-2xl bg-white px-4 py-3 text-sm font-black text-indigo-700 shadow-lg shadow-indigo-950/15">
                    {item.label}
                  </button>
                ))}
              </div>
            </div>
            <div className="mx-auto grid h-48 w-48 place-items-center rounded-full bg-white/12 p-3 shadow-inner backdrop-blur">
              <div className="grid h-full w-full place-items-center rounded-full" style={{ background: `conic-gradient(#22d3ee ${readiness * 3.6}deg, rgba(255,255,255,0.18) 0deg)` }}>
                <div className="kk-reports-ring-core grid h-32 w-32 place-items-center rounded-full bg-indigo-900/88 text-center shadow-2xl">
                  <div>
                    <p className="text-4xl font-black">%{readiness}</p>
                    <p className="text-xs font-black uppercase tracking-wide text-violet-100/70">hazır</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
        <div className="premium-card rounded-[2rem] p-5">
          <h2 className="text-xl font-black text-slate-900">Rapor özeti</h2>
          <div className="mt-4 grid grid-cols-2 gap-3">
            <ReportMetric label="Tahmini net" value={totalEstimatedNet} />
            <ReportMetric label="Doğru oranı" value={`%${game.accuracy}`} />
            <ReportMetric label="Haftalık görev" value={weeklyTotal} />
            <ReportMetric label="Açık yanlış" value={openWrongs} />
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            <button type="button" onClick={() => window.print()} className="button-pop inline-flex items-center gap-2 rounded-2xl border border-white/70 bg-white/78 px-4 py-3 text-sm font-black text-indigo-700 shadow-sm hover:bg-indigo-600 hover:text-white">
              <Printer size={16} /> Çıktı al
            </button>
            <button type="button" onClick={() => window.print()} className="button-pop inline-flex items-center gap-2 rounded-2xl border border-white/70 bg-white/78 px-4 py-3 text-sm font-black text-violet-700 shadow-sm hover:bg-violet-600 hover:text-white">
              <Download size={16} /> PDF hazırla
            </button>
          </div>
        </div>
      </div>

      <div className="premium-card rounded-[2rem] p-5">
        <div className="flex flex-col justify-between gap-3 md:flex-row md:items-center">
          <div>
            <h2 className="text-2xl font-black text-slate-900">Deneme Sınavları</h2>
            <p className="mt-1 font-bold text-slate-500">Haftalık LGS denemeleri rapora otomatik işlenir.</p>
          </div>
          <button type="button" onClick={() => navigate("/app/exams")} className="button-pop rounded-2xl bg-gradient-to-r from-indigo-600 to-violet-500 px-4 py-3 text-sm font-black text-white shadow-lg shadow-indigo-400/20">Sınavlara git</button>
        </div>
        <div className="mt-4 grid gap-3 md:grid-cols-4">
          <ReportMetric label="Son deneme puanı" value={latestWeeklyExam?.scoreEstimated || examStats.lastScore || "-"} />
          <ReportMetric label="Son sıralama" value={latestWeeklyExam?.rankFinal || "Geçici"} />
          <ReportMetric label="Ortalama puan" value={examStats.averageScore || "-"} />
          <ReportMetric label="Çözülen deneme" value={examStats.completedCount || 0} />
        </div>
        {latestWeeklyExam?.byLesson?.length ? (
          <div className="mt-4 overflow-hidden rounded-3xl border border-white/70 bg-white/70">
            <div className="grid gap-2 p-3 md:grid-cols-3">
              {latestWeeklyExam.byLesson.map((lesson) => (
                <div key={`weekly-${lesson.lesson}`} className="rounded-2xl bg-slate-50 p-3">
                  <p className="font-black text-slate-900">{lesson.label || lesson.lesson}</p>
                  <p className="mt-1 text-sm font-bold text-slate-500">{lesson.correct}D · {lesson.wrong}Y · {lesson.blank}B · {lesson.net} net</p>
                </div>
              ))}
            </div>
          </div>
        ) : null}
      </div>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_24rem]">
        <div className="level-map-panel rounded-[2rem] p-5">
          <div className="flex flex-col justify-between gap-3 md:flex-row md:items-center">
            <div>
              <h2 className="text-2xl font-black">Deneme ve net gelişimi</h2>
              <p className="mt-1 text-sm font-bold text-slate-500 dark:text-slate-300">Son denemeler raporda çizgi/bar görünümüyle izlenir.</p>
            </div>
            <span className="w-fit rounded-full bg-indigo-50 px-4 py-2 text-sm font-black text-indigo-700 ring-1 ring-indigo-100 dark:bg-indigo-500/15 dark:text-indigo-100 dark:ring-indigo-400/20">
              En yüksek {highestNet} net
            </span>
          </div>
          <div className="mt-5 grid min-h-[220px] items-end gap-3 sm:grid-cols-5">
            {examTrend.map((item, index) => {
              const net = Number(item.net || item.score || 0);
              const height = Math.max(10, Math.round((net / highestNet) * 100));
              return (
                <div key={`${item.date || item.label}-${index}`} className="flex h-full min-h-[210px] flex-col justify-end rounded-3xl border border-white/70 bg-white/64 p-3 shadow-inner backdrop-blur dark:border-white/10 dark:bg-indigo-900/35">
                  <p className="mb-2 text-center text-sm font-black text-slate-900 dark:text-slate-100">{net}</p>
                  <div className="flex h-36 items-end rounded-2xl bg-slate-100 p-1 dark:bg-slate-800">
                    <div className="w-full rounded-2xl bg-gradient-to-t from-indigo-700 via-violet-500 to-emerald-300 shadow-lg shadow-violet-300/20" style={{ height: `${height}%` }} />
                  </div>
                  <p className="mt-2 truncate text-center text-xs font-black text-slate-500 dark:text-slate-300">{item.date || item.label || `${index + 1}. deneme`}</p>
                </div>
              );
            })}
          </div>
        </div>
        <div className="premium-card rounded-[2rem] p-5">
          <h2 className="text-2xl font-black text-slate-900">Derslit yorumu</h2>
          <p className="mt-2 font-bold leading-7 text-slate-500">Hazırlık puanın %{readiness}. Açık yanlış sayısı {openWrongs}. Bugün {focusTopicName} çalışılırsa rapor dengesi daha hızlı toparlanır.</p>
          <div className="mt-4 rounded-3xl bg-gradient-to-br from-indigo-50 to-violet-50 p-4">
            <p className="font-black text-slate-900">3 günlük tekrar</p>
            <ol className="mt-3 space-y-2 text-sm font-bold text-slate-600">
              <li>1. gün: {focusTopicName} kısa anlatım + 5 orta soru.</li>
              <li>2. gün: Yanlış şık nedenlerini yazarak 10 soru.</li>
              <li>3. gün: LGS tarzı 15 dakikalık karma test.</li>
            </ol>
            <button type="button" onClick={() => navigate(`/app/quiz/${focusTopicId}?difficulty=Zor&count=5`)} className="button-pop mt-4 rounded-2xl bg-gradient-to-r from-indigo-600 to-violet-500 px-4 py-3 text-sm font-black text-white shadow-lg shadow-indigo-400/20">Plan testine başla</button>
          </div>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <div className="premium-card rounded-[2rem] p-5">
          <h2 className="text-2xl font-black text-slate-900">Ders bazlı net tahmini</h2>
          <div className="mt-4 space-y-3">
            {lessonReports.map((lesson) => (
              <div key={lesson.id} className="rounded-3xl border border-white/70 bg-white/70 p-4 shadow-inner backdrop-blur">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="font-black text-slate-900">{lesson.name}</p>
                    <p className="text-sm font-bold text-slate-500">{lesson.answered} cevap · {lesson.wrongCount} açık yanlış</p>
                  </div>
                  <p className="text-xl font-black text-indigo-600">{lesson.estimatedNet}/{lesson.maxNet} net</p>
                </div>
                <div className="mt-3 h-3 overflow-hidden rounded-full bg-slate-100">
                  <div className="h-full rounded-full bg-gradient-to-r from-indigo-600 to-violet-400" style={{ width: `${lesson.success}%` }} />
                </div>
              </div>
            ))}
          </div>
        </div>
        <div className="grid gap-5">
          <ReportTopicList title="Öncelikli zayıf kazanımlar" items={weakTopics} empty="Şu an %80 altı açık kazanım görünmüyor. Karma testle yeni ölçüm alabilirsin." tone="weak" />
          <ReportTopicList title="Güçlü kazanımlar" items={strongTopics} empty="Güçlü konu listesi için birkaç test sonucu daha gerekiyor." tone="strong" />
        </div>
      </div>
    </section>
  );
}

function ReportMetric({ label, value }) {
  return (
    <div className="rounded-3xl border border-white/70 bg-white/72 p-4 shadow-inner backdrop-blur">
      <p className="text-xs font-black uppercase tracking-wide text-slate-400">{label}</p>
      <p className="mt-1 text-2xl font-black text-slate-900">{value}</p>
    </div>
  );
}

function ReportTopicList({ title, items, empty, tone }) {
  const strong = tone === "strong";
  return (
    <div className="premium-card rounded-[2rem] p-5">
      <h2 className="text-2xl font-black text-slate-900">{title}</h2>
      <div className="mt-4 space-y-3">
        {items.length ? items.map((item, index) => (
          <div key={`${item.lesson}-${item.topic}-${index}`} className="rounded-3xl border border-white/70 bg-white/70 p-4 shadow-inner backdrop-blur">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-sm font-black text-slate-400">{item.lesson}</p>
                <p className="font-black text-slate-900">{item.topic}</p>
              </div>
              <span className={`rounded-2xl px-3 py-2 text-sm font-black ${strong ? "bg-emerald-100 text-emerald-700" : "bg-orange-100 text-orange-700"}`}>
                %{item.mastery ?? item.success ?? 0}
              </span>
            </div>
          </div>
        )) : (
          <p className="rounded-3xl bg-slate-50 p-4 font-bold text-slate-500">{empty}</p>
        )}
      </div>
    </div>
  );
}

function BadgeCard({ badge, unlocked }) {
  return (
    <div className={`interactive-card rounded-3xl p-4 ${unlocked ? `${badge.color} soft-glow` : "border border-white/70 bg-white/55 text-slate-400 shadow-inner backdrop-blur"}`}>
      <Award />
      <h3 className="mt-4 font-black">{badge.name}</h3>
      <p className="mt-1 text-sm font-bold opacity-80">{badge.detail}</p>
      {!unlocked ? <p className="mt-2 text-xs font-black">Kilitli · {badge.requirement}</p> : null}
    </div>
  );
}

const shopItemVisuals = {
  "streak-freeze": { icon: ShieldCheck, tone: "freeze" },
  "heart-pack": { icon: Heart, tone: "heart" },
  "xp-boost": { icon: Zap, tone: "boost" },
  "turquoise-frame": { icon: Award, tone: "frame" },
  "profile-card": { icon: UserRound, tone: "profile" },
  "purple-avatar": { icon: Sparkles, tone: "avatar" },
  "daily-chest": { icon: Gift, tone: "reward" },
};

function PlusBadgeCard({ badge }) {
  return (
    <div className="interactive-card rounded-3xl border border-indigo-200 bg-indigo-950 p-4 text-white shadow-lg shadow-indigo-950/12">
      <Sparkles />
      <h3 className="mt-4 font-black">{badge}</h3>
      <p className="mt-1 text-sm font-bold text-indigo-100">KonuKazan+ üyeliği ile aktif.</p>
      <p className="mt-2 text-xs font-black text-indigo-200">Plus · Aktif</p>
    </div>
  );
}

function examStorageKey(userId, examId, sessionType = "full") {
  return `konukazan-weekly-exam:${userId || "demo"}:${examId}:${sessionType}`;
}

function formatExamDate(value) {
  return new Intl.DateTimeFormat("tr-TR", { dateStyle: "medium", timeStyle: "short" }).format(new Date(value));
}

function formatLongDuration(seconds) {
  const safe = Math.max(0, Number(seconds) || 0);
  const days = Math.floor(safe / 86400);
  const hours = Math.floor((safe % 86400) / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  if (days) return `${days} gün ${hours} saat kaldı`;
  if (hours) return `${hours} saat ${minutes} dk kaldı`;
  return `${minutes} dk kaldı`;
}

function weeklyExamStatus(exam, attempt) {
  const now = Date.now();
  if (attempt?.status === "submitted") return "Tamamlandı";
  if (attempt?.status === "started") return "Başlandı";
  if (now > new Date(exam.endAt).getTime()) return "Süresi bitti";
  return "Açık";
}

const emptyLgsCalculatorScores = () => Object.fromEntries(lgsExamLessons.map((lesson) => [lesson.lesson, { correct: 0, wrong: 0 }]));

function clampLgsInput(value, min, max) {
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) return min;
  return Math.min(max, Math.max(min, Math.trunc(parsed)));
}

function LgsScoreCalculator({ lastResult }) {
  const [scores, setScores] = useState(() => emptyLgsCalculatorScores());
  const result = useMemo(() => calculateLgsPlacementScore(scores), [scores]);
  const canUseLastResult = Boolean(lastResult?.byLesson?.length);

  const updateLessonScore = (lesson, field, value) => {
    setScores((current) => {
      const previous = current[lesson.lesson] || { correct: 0, wrong: 0 };
      const next = { ...previous, [field]: clampLgsInput(value, 0, lesson.count) };
      if (next.correct + next.wrong > lesson.count) {
        const otherField = field === "correct" ? "wrong" : "correct";
        next[otherField] = Math.max(0, lesson.count - next[field]);
      }
      return { ...current, [lesson.lesson]: next };
    });
  };

  const fillFromLastResult = () => {
    if (!canUseLastResult) return;
    const next = emptyLgsCalculatorScores();
    lastResult.byLesson.forEach((lesson) => {
      if (next[lesson.lesson]) {
        next[lesson.lesson] = {
          correct: clampLgsInput(lesson.correct, 0, lesson.total || lesson.count || 20),
          wrong: clampLgsInput(lesson.wrong, 0, lesson.total || lesson.count || 20),
        };
      }
    });
    setScores(next);
  };

  return (
    <div className="premium-card overflow-hidden rounded-[2rem] p-0">
      <div className="grid gap-0 xl:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="p-5 md:p-6">
          <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
            <div>
              <p className="inline-flex items-center gap-2 rounded-full bg-indigo-50 px-3 py-2 text-sm font-black text-indigo-700"><Calculator size={16} /> MEB mantığıyla hesaplama</p>
              <h2 className="mt-3 text-2xl font-black text-slate-900">LGS Puan Hesaplama</h2>
              <p className="mt-2 max-w-3xl font-bold leading-7 text-slate-500">
                Doğru ve yanlış sayılarını gir; net, standart puan, ağırlıklı standart puan ve 100-500 arası LGS puanı aynı hesap motoruyla oluşsun.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <GhostButton onClick={fillFromLastResult} disabled={!canUseLastResult}>Son denemeden doldur</GhostButton>
              <GhostButton onClick={() => setScores(emptyLgsCalculatorScores())}><RotateCcw size={16} /> Sıfırla</GhostButton>
            </div>
          </div>

          <div className="mt-5 overflow-hidden rounded-[1.6rem] border border-slate-200/80 bg-white/80">
            <div className="hidden grid-cols-[1.4fr_0.7fr_0.7fr_0.7fr_0.7fr] gap-3 border-b border-slate-200 px-4 py-3 text-xs font-black uppercase tracking-wide text-slate-500 md:grid">
              <span>Ders</span>
              <span>Doğru</span>
              <span>Yanlış</span>
              <span>Boş</span>
              <span>Net</span>
            </div>
            <div className="divide-y divide-slate-200/80">
              {result.lessons.map((lesson) => {
                const current = scores[lesson.lesson] || { correct: 0, wrong: 0 };
                return (
                  <div key={lesson.lesson} className="grid gap-3 px-4 py-4 md:grid-cols-[1.4fr_0.7fr_0.7fr_0.7fr_0.7fr] md:items-center">
                    <div className="min-w-0">
                      <p className="truncate font-black text-slate-900">{lesson.label}</p>
                      <p className="text-sm font-bold text-slate-500">{lesson.count} soru · katsayı {lesson.coefficient}</p>
                    </div>
                    <label className="grid gap-1 text-sm font-black text-slate-600">
                      <span className="md:hidden">Doğru</span>
                      <input className="h-11 rounded-2xl border border-slate-200 bg-white px-3 font-black text-slate-900 outline-none focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100" type="number" inputMode="numeric" min="0" max={lesson.count} value={current.correct} onChange={(event) => updateLessonScore(lesson, "correct", event.target.value)} />
                    </label>
                    <label className="grid gap-1 text-sm font-black text-slate-600">
                      <span className="md:hidden">Yanlış</span>
                      <input className="h-11 rounded-2xl border border-slate-200 bg-white px-3 font-black text-slate-900 outline-none focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100" type="number" inputMode="numeric" min="0" max={lesson.count} value={current.wrong} onChange={(event) => updateLessonScore(lesson, "wrong", event.target.value)} />
                    </label>
                    <div>
                      <span className="md:hidden text-sm font-black text-slate-600">Boş: </span>
                      <span className="font-black text-slate-700">{lesson.blank}</span>
                    </div>
                    <div>
                      <span className="md:hidden text-sm font-black text-slate-600">Net: </span>
                      <span className="font-black text-indigo-700">{lesson.net}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <aside className="kk-lgs-score-summary border-t border-white/40 p-5 xl:border-l xl:border-t-0">
          <p className="kk-lgs-score-kicker text-sm font-black">{lgsScoreSettings.year} LGS puanın</p>
          <h3 className="kk-lgs-score-value mt-2 text-5xl font-black tracking-tight">{result.score}</h3>
          <div className="mt-4 grid grid-cols-2 gap-2">
            <div className="kk-lgs-score-metric">
              <span>Toplam net</span>
              <strong>{result.totalNet}</strong>
            </div>
            <div className="kk-lgs-score-metric">
              <span>Ağırlıklı SP</span>
              <strong>{result.totalWeightedStandardScore}</strong>
            </div>
          </div>
          <div className="kk-lgs-score-formula mt-5 space-y-3 rounded-[1.4rem] p-4 text-sm font-bold leading-6">
            <p><strong>Net:</strong> Doğru - Yanlış / 3</p>
            <p><strong>Standart puan:</strong> 50 + 10 x ((Net - Ortalama) / Standart Sapma)</p>
            <p><strong>MSP:</strong> Ağırlıklı standart puanın 100-500 ölçeğine dönüşmüş hali.</p>
          </div>
          <p className="kk-lgs-score-note mt-4 text-xs font-bold leading-5">{lgsScoreSettings.note}</p>
        </aside>
      </div>
    </div>
  );
}

function clampObpInput(value) {
  const parsed = Number(String(value).replace(",", "."));
  if (!Number.isFinite(parsed)) return 0;
  return Math.min(100, Math.max(0, parsed));
}

function formatDecimal(value, digits = 1) {
  return new Intl.NumberFormat("tr-TR", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(Number(value) || 0);
}

function getObpLevel(score) {
  if (score >= 90) return { label: "Çok iyi", description: "Akademik başarın oldukça yüksek.", badge: "Yüksek seviye", tone: "green" };
  if (score >= 80) return { label: "İyi", description: "Başarılı bir seviyedesin.", badge: "Dengeli görünüm", tone: "yellow" };
  if (score >= 70) return { label: "Geliştirilebilir", description: "Biraz daha planlı çalışmayla yukarı çıkabilirsin.", badge: "Gelişim alanı", tone: "orange" };
  return { label: "Düzenli çalışmayla yükseltilebilir", description: "Düzenli çalışmayla daha iyi bir ortalama yakalayabilirsin.", badge: "Destek gerekli", tone: "red" };
}

function getObpRecommendation(scores, average) {
  const entries = [
    { key: "grade6", label: "6. sınıf", value: scores.grade6 },
    { key: "grade7", label: "7. sınıf", value: scores.grade7 },
    { key: "grade8", label: "8. sınıf", value: scores.grade8 },
  ].sort((a, b) => a.value - b.value);

  const lowest = entries[0];
  if (average >= 90) return `Derslit AI Tavsiyesi: ${lowest.label} puanını korurken Matematik ve Fen tekrarlarını düzenli sürdür. Günlük plan ve seri takibi bu seviyeyi korumaya yardımcı olur.`;
  if (average >= 80) return `Derslit AI Tavsiyesi: En düşük görünen alan ${lowest.label}. Kısa tekrar blokları ve konu testleri ile ortalamanı daha dengeli hale getirebilirsin.`;
  if (average >= 70) return `Derslit AI Tavsiyesi: ${lowest.label} puanın diğer sınıflara göre biraz geride. Haftalık tekrar ve mini testlerle bu farkı azaltmaya odaklan.`;
  return `Derslit AI Tavsiyesi: Önceliği ${lowest.label} puanına ver. Düzenli çalışma planı, konu videoları ve testlerle ortalaman zaman içinde yükseltilebilir.`;
}

function ObpHeroIllustration() {
  return (
    <div className="kk-obp-visual-shell">
      <div className="kk-obp-visual-grid">
        <div className="kk-obp-visual-card is-student">
          <div className="kk-obp-visual-icon"><UserRound size={34} /></div>
          <div>
            <span>Öğrenci</span>
            <strong>Çalışma ritmi</strong>
            <p>Düzenli not takibi, mini test ve günlük plan.</p>
          </div>
        </div>
        <div className="kk-obp-visual-card is-book">
          <div className="kk-obp-visual-icon"><BookOpen size={30} /></div>
          <div>
            <span>Dersler</span>
            <strong>6, 7 ve 8. sınıf</strong>
            <p>Yıl sonu başarı puanları ortalamayı birlikte oluşturur.</p>
          </div>
        </div>
        <div className="kk-obp-visual-chart">
          <div className="kk-obp-visual-kicker"><BarChart3 size={16} /> Başarı grafiği</div>
          <div className="kk-obp-bars" aria-hidden="true">
            <span style={{ height: "44%" }} />
            <span style={{ height: "62%" }} />
            <span style={{ height: "82%" }} />
            <span style={{ height: "100%" }} />
          </div>
          <div className="kk-obp-visual-foot">
            <strong>Yükselen ortalama</strong>
            <p>Notların arttıkça tahmini OBP puanın da güçlenir.</p>
          </div>
        </div>
      </div>
      <div className="kk-obp-visual-floating is-left"><Sparkles size={18} /> Derslit AI</div>
      <div className="kk-obp-visual-floating is-right"><Trophy size={18} /> LGS 2027</div>
    </div>
  );
}

const LGS_PREFERENCE_STORAGE_KEY = "konukazan:lgs-preferences:v1";
const PREFERENCE_PAGE_SIZE = 25;

function parseStoredPreferenceList() {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(LGS_PREFERENCE_STORAGE_KEY);
    if (!raw) return [];
    const ids = JSON.parse(raw);
    return Array.isArray(ids) ? ids.filter((item) => typeof item === "string") : [];
  } catch {
    return [];
  }
}

function persistPreferenceList(ids) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(LGS_PREFERENCE_STORAGE_KEY, JSON.stringify(ids));
}

function estimateAdmissionChance(score, school) {
  const diff = Number(score) - Number(school.taban_puan);
  const percentileBoost = Math.max(0, 6 - Number((school.clean_percentile ?? school.yuzdelik_dilim) || 0));
  const chance = Math.max(8, Math.min(96, Math.round(50 + diff * 3.4 - percentileBoost * 1.8)));
  const tone = chance >= 70 ? "safe" : chance >= 40 ? "balanced" : "risky";
  const summary = tone === "safe" ? "Bu okul güvenli tercih." : tone === "balanced" ? "Bu okul sınırda tercih." : "Puanına göre bu okul riskli.";
  return { chance, tone, summary };
}

function moveItem(list, fromIndex, toIndex) {
  const next = [...list];
  const [item] = next.splice(fromIndex, 1);
  next.splice(toIndex, 0, item);
  return next;
}

function normalizePreferenceSchools(list) {
  const sorted = [...list].sort(
    (a, b) => b.taban_puan - a.taban_puan || a.yuzdelik_dilim - b.yuzdelik_dilim || a.okul_adi.localeCompare(b.okul_adi, "tr"),
  );
  const rawPercentiles = sorted.map((item) => {
    const raw = Number(item.yuzdelik_dilim);
    return Number.isFinite(raw) && raw >= 0.01 && raw <= 100 ? raw : null;
  });
  const cleanedPercentiles = [...rawPercentiles];

  const interpolatePercentile = (prevIndex, nextIndex, currentIndex) => {
    const prevValue = prevIndex >= 0 ? cleanedPercentiles[prevIndex] : null;
    const nextValue = nextIndex >= 0 ? rawPercentiles[nextIndex] : null;
    if (prevValue != null && nextValue != null) {
      const prevScore = Number(sorted[prevIndex].taban_puan || 0);
      const nextScore = Number(sorted[nextIndex].taban_puan || 0);
      const currentScore = Number(sorted[currentIndex].taban_puan || 0);
      const denominator = prevScore - nextScore;
      const progress = denominator > 0 ? (prevScore - currentScore) / denominator : 0.5;
      return prevValue + (nextValue - prevValue) * Math.max(0, Math.min(1, progress));
    }
    if (prevValue != null) return prevValue;
    if (nextValue != null) return nextValue;
    return 99.99;
  };

  for (let index = 0; index < cleanedPercentiles.length; index += 1) {
    let prevIndex = index - 1;
    let nextIndex = index + 1;

    while (prevIndex >= 0 && cleanedPercentiles[prevIndex] == null) prevIndex -= 1;
    while (nextIndex < rawPercentiles.length && rawPercentiles[nextIndex] == null) nextIndex += 1;

    const currentValue = cleanedPercentiles[index];
    const prevValue = prevIndex >= 0 ? cleanedPercentiles[prevIndex] : null;
    const nextValue = nextIndex < rawPercentiles.length ? rawPercentiles[nextIndex] : null;
    const isBelowPrev = currentValue != null && prevValue != null && currentValue < prevValue;
    const isAboveNext = currentValue != null && nextValue != null && currentValue > nextValue;

    if (currentValue == null || isBelowPrev || isAboveNext) {
      cleanedPercentiles[index] = interpolatePercentile(prevIndex, nextIndex < rawPercentiles.length ? nextIndex : -1, index);
    }
  }

  return sorted.map((item, index) => ({
    ...item,
    clean_percentile: Number((cleanedPercentiles[index] ?? 99.99).toFixed(2)),
  }));
}

export function ObpCalculatorPage({ standalone = false }) {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState("obp");
  const [scores, setScores] = useState({ grade6: "", grade7: "", grade8: "" });
  const [hasCalculated, setHasCalculated] = useState(false);
  const [animatedProgress, setAnimatedProgress] = useState(0);
  const [filters, setFilters] = useState({
    score: 420,
    province: "",
    district: "",
    types: [],
    query: "",
    program: "",
    language: "",
    minPoint: 0,
    maxPoint: 500,
    minPercentile: 0,
    maxPercentile: 100,
  });
  const [preferenceList, setPreferenceList] = useState(() => parseStoredPreferenceList());
  const [draggedSchoolId, setDraggedSchoolId] = useState("");
  const [preferencePage, setPreferencePage] = useState(1);
  const obpAnimationTimer = useRef(null);

  const computed = useMemo(() => {
    const grade6 = clampObpInput(scores.grade6);
    const grade7 = clampObpInput(scores.grade7);
    const grade8 = clampObpInput(scores.grade8);
    const total = grade6 + grade7 + grade8;
    const average = Number((total / 3).toFixed(4));
    const lowest = Math.min(grade6, grade7, grade8);
    const highest = Math.max(grade6, grade7, grade8);
    return {
      grade6,
      grade7,
      grade8,
      total,
      average,
      lowest,
      highest,
      spread: Number((highest - lowest).toFixed(4)),
    };
  }, [scores]);

  const level = getObpLevel(computed.average);
  const recommendation = getObpRecommendation(computed, computed.average);
  const allFilled = Object.values(scores).every((value) => String(value).trim() !== "");
  const preferenceSchoolsData = useMemo(() => normalizePreferenceSchools(lgsPreferenceSchools), []);
  const provinceOptions = useMemo(
    () => [...new Set(preferenceSchoolsData.map((item) => item.il))].sort((a, b) => a.localeCompare(b, "tr")),
    [preferenceSchoolsData],
  );
  const schoolsInProvince = useMemo(
    () => preferenceSchoolsData.filter((item) => !filters.province || item.il === filters.province),
    [filters.province, preferenceSchoolsData],
  );
  const districtOptions = useMemo(
    () => [...new Set(schoolsInProvince.map((item) => item.ilce))].filter(Boolean).sort((a, b) => a.localeCompare(b, "tr")),
    [schoolsInProvince],
  );
  const activeDistrict = districtOptions.includes(filters.district) ? filters.district : "";
  const schoolsInRegion = useMemo(
    () => schoolsInProvince.filter((item) => !activeDistrict || item.ilce === activeDistrict),
    [activeDistrict, schoolsInProvince],
  );
  const schoolTypeOptions = useMemo(
    () => [...new Set(schoolsInRegion.map((item) => item.okul_turu))].filter(Boolean).sort((a, b) => a.localeCompare(b, "tr")),
    [schoolsInRegion],
  );
  const programOptions = useMemo(
    () => [...new Set(schoolsInRegion.map((item) => item.program_adi))].filter(Boolean).sort((a, b) => a.localeCompare(b, "tr")),
    [schoolsInRegion],
  );
  const languageOptions = useMemo(
    () => [...new Set(schoolsInRegion.map((item) => item.dil))].filter(Boolean).sort((a, b) => a.localeCompare(b, "tr")),
    [schoolsInRegion],
  );
  const filteredSchools = useMemo(() => {
    return preferenceSchoolsData
      .filter((item) => !filters.province || item.il === filters.province)
      .filter((item) => !activeDistrict || item.ilce === activeDistrict)
      .filter((item) => !filters.types.length || filters.types.includes(item.okul_turu))
      .filter((item) => !filters.program || item.program_adi === filters.program)
      .filter((item) => !filters.language || item.dil === filters.language)
      .filter((item) => !filters.query || item.okul_adi.toLocaleLowerCase("tr").includes(filters.query.toLocaleLowerCase("tr")) || String(item.okul_kodu || "").includes(filters.query))
      .filter((item) => item.taban_puan >= Number(filters.minPoint) && item.taban_puan <= Number(filters.maxPoint))
      .filter((item) => item.clean_percentile >= Number(filters.minPercentile) && item.clean_percentile <= Number(filters.maxPercentile))
      .sort((a, b) => b.taban_puan - a.taban_puan || a.clean_percentile - b.clean_percentile || a.okul_adi.localeCompare(b.okul_adi, "tr"));
  }, [activeDistrict, filters, preferenceSchoolsData]);
  const totalPreferencePages = Math.max(1, Math.ceil(filteredSchools.length / PREFERENCE_PAGE_SIZE));
  const currentPreferencePage = Math.min(preferencePage, totalPreferencePages);
  const pagedSchools = useMemo(() => {
    const start = (currentPreferencePage - 1) * PREFERENCE_PAGE_SIZE;
    return filteredSchools.slice(start, start + PREFERENCE_PAGE_SIZE);
  }, [currentPreferencePage, filteredSchools]);
  const preferenceSchools = useMemo(() => {
    return preferenceList
      .map((id) => preferenceSchoolsData.find((item) => item.id === id))
      .filter(Boolean);
  }, [preferenceList, preferenceSchoolsData]);
  const preferenceSummarySchools = useMemo(() => preferenceSchools.slice(0, 3), [preferenceSchools]);
  const averagePreferencePoint = useMemo(() => {
    if (!preferenceSchools.length) return 0;
    return Number((preferenceSchools.reduce((sum, school) => sum + Number(school.taban_puan || 0), 0) / preferenceSchools.length).toFixed(4));
  }, [preferenceSchools]);

  useEffect(() => () => {
    if (obpAnimationTimer.current) window.clearTimeout(obpAnimationTimer.current);
  }, []);

  useEffect(() => {
    persistPreferenceList(preferenceList);
  }, [preferenceList]);

  useEffect(() => {
    const faqSchema = {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: [
        {
          "@type": "Question",
          name: "OBP nedir?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "OBP, ortaokul başarı puanını gösteren ortalama değerdir. Bu sayfa 6, 7 ve 8. sınıf yıl sonu başarı puanlarına göre tahmini bir sonuç üretir.",
          },
        },
        {
          "@type": "Question",
          name: "OBP nasıl hesaplanır?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "Bu araçta OBP, 6. sınıf, 7. sınıf ve 8. sınıf yıl sonu başarı puanlarının toplanıp 3'e bölünmesiyle hesaplanır.",
          },
        },
        {
          "@type": "Question",
          name: "OBP LGS puanına eklenir mi?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "Hayır. OBP merkezi LGS puanına doğrudan eklenmez. Ancak yerel yerleştirmelerde ve puan eşitliği durumlarında önemli olabilir.",
          },
        },
      ],
    };

    const scriptId = "kk-obp-faq-schema";
    let script = document.getElementById(scriptId);
    if (!script) {
      script = document.createElement("script");
      script.id = scriptId;
      script.type = "application/ld+json";
      document.head.appendChild(script);
    }
    script.textContent = JSON.stringify(faqSchema);
    return () => {
      if (script?.parentNode) script.parentNode.removeChild(script);
    };
  }, []);

  const infoCards = [
    {
      icon: Award,
      title: "OBP Nedir?",
      description: "OBP, öğrencinin 6, 7 ve 8. sınıf yıl sonu başarı puanlarının ortalamasını gösteren değerdir.",
    },
    {
      icon: Calculator,
      title: "OBP Nasıl Hesaplanır?",
      description: "Üç sınıfın yıl sonu başarı puanı toplanır ve 3'e bölünür. Sonuç 4 basamaklı gösterilir.",
    },
    {
      icon: Target,
      title: "LGS’de Nerede Önemlidir?",
      description: "Merkezi puana eklenmez; ancak yerel yerleştirmelerde ve puan eşitliğinde önemli olabilir.",
    },
  ];

  const infoPanels = [
    {
      title: "OBP LGS Puanına Eklenir mi?",
      body: "Hayır. OBP, merkezi LGS puanına doğrudan eklenmez. LGS puanı sınavdaki doğru ve yanlışlara göre hesaplanır.",
    },
    {
      title: "OBP Nerede Kullanılır?",
      body: "OBP özellikle sınavsız yerel yerleştirmelerde önemlidir. Aynı zamanda merkezi yerleştirmede LGS puanı eşit olan öğrenciler arasında öncelik belirlemede kullanılır.",
    },
    {
      title: "Puan Eşitliğinde Nelere Bakılır?",
      body: "LGS puanı eşit olduğunda sırasıyla OBP, 8. sınıf yıl sonu başarı puanı, 7. sınıf yıl sonu başarı puanı, 6. sınıf yıl sonu başarı puanı ve devamsızlık gibi kriterler dikkate alınabilir.",
    },
  ];

  const handleCalculate = () => {
    if (!allFilled) return;
    if (obpAnimationTimer.current) window.clearTimeout(obpAnimationTimer.current);
    setHasCalculated(true);
    setAnimatedProgress(0);
    obpAnimationTimer.current = window.setTimeout(() => setAnimatedProgress(computed.average), 60);
  };

  const addSchoolToPreferences = (schoolId) => {
    setPreferenceList((current) => (current.includes(schoolId) ? current : [...current, schoolId]));
  };

  const removeSchoolFromPreferences = (schoolId) => {
    setPreferenceList((current) => current.filter((item) => item !== schoolId));
  };

  const toggleType = (type) => {
    setPreferencePage(1);
    setFilters((current) => {
      const hasType = current.types.includes(type);
      const nextTypes = hasType ? current.types.filter((item) => item !== type) : [...current.types, type];
      return { ...current, types: nextTypes };
    });
  };

  const updatePreferenceFilters = (updater) => {
    setPreferencePage(1);
    setFilters((current) => (typeof updater === "function" ? updater(current) : updater));
  };

  const resetPreferenceFilters = () => {
    setPreferencePage(1);
    setFilters({
      score: 420,
      province: "",
      district: "",
      types: [],
      query: "",
      program: "",
      language: "",
      minPoint: 0,
      maxPoint: 500,
      minPercentile: 0,
      maxPercentile: 100,
    });
  };

  return (
    <section className={`kk-obp-page ${standalone ? "kk-obp-page-standalone" : "page-enter"}`}>
      <div className="kk-obp-bg" aria-hidden="true" />
      <div className="kk-obp-shell">
        <section className="kk-obp-hero">
          <div className="kk-obp-copy">
            <span className="kk-obp-chip"><Brain size={16} /> KonuKazan LGS Tercih Merkezi</span>
            <h1>LGS Tercih Merkezi</h1>
            <p className="kk-obp-lead">
              OBP hesapla, puanına göre okul filtrele, tercih listeni sırala ve Derslit AI ile risk analizini gör.
            </p>
            <p className="kk-obp-note">
              OBP sekmesinde akademik ortalamanı gör. Tercihlerim sekmesinde il, ilçe ve okul türüne göre hedef listenı oluştur.
            </p>
            <div className="kk-obp-tabs" role="tablist" aria-label="LGS tercih merkezi sekmeleri">
              <button type="button" role="tab" aria-selected={activeTab === "obp"} className={`kk-obp-tab ${activeTab === "obp" ? "is-active" : ""}`} onClick={() => setActiveTab("obp")}>
                OBP Hesaplama
              </button>
              <button type="button" role="tab" aria-selected={activeTab === "preferences"} className={`kk-obp-tab ${activeTab === "preferences" ? "is-active" : ""}`} onClick={() => setActiveTab("preferences")}>
                Tercihlerim
              </button>
            </div>
            <div className="kk-obp-actions">
              <button
                type="button"
                onClick={() => {
                  setActiveTab("obp");
                  document.getElementById("obp-calculator")?.scrollIntoView({ behavior: "smooth", block: "start" });
                }}
                className="kk-obp-primary"
              >
                OBP'yi Hesapla
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveTab("preferences");
                  document.getElementById("kk-preferences")?.scrollIntoView({ behavior: "smooth", block: "start" });
                }}
                className="kk-obp-secondary"
              >
                Tercihleri Aç
              </button>
              <button
                type="button"
                onClick={() => navigate(standalone ? "/register" : "/app/dashboard")}
                className="kk-obp-secondary"
              >
                {standalone ? "KonuKazan’a Başla" : "Panele Dön"}
              </button>
            </div>
            <div className="kk-obp-mini-stats" aria-label="KonuKazan özellikleri">
              {[
                ["Derslit AI", "Kişisel tavsiye"],
                ["XP Sistemi", "İstikrar takibi"],
                ["Gelişim Takibi", "İlerleme görünümü"],
                ["Günlük Plan", "Düzenli ilerleme"],
              ].map(([title, detail]) => (
                <div key={title}>
                  <strong>{title}</strong>
                  <span>{detail}</span>
                </div>
              ))}
            </div>
          </div>
          <ObpHeroIllustration />
        </section>

        {activeTab === "obp" ? (
        <>
        <section className="kk-obp-section">
          <div className="kk-obp-section-head">
            <span>Önce mantık</span>
            <h2>OBP’yi hesaplamadan önce neyi ifade ettiğini bil</h2>
            <p>
              Aşağıdaki kartlar, OBP’nin ne olduğunu ve LGS 2027 sürecinde neden takip edildiğini kısa ve anlaşılır şekilde özetler.
            </p>
          </div>
          <div className="kk-obp-info-grid">
            {infoCards.map((card) => (
              <article key={card.title} className="kk-obp-info-card kk-obp-light-card">
                <div className="kk-obp-info-icon"><card.icon size={22} /></div>
                <h3>{card.title}</h3>
                <p>{card.description}</p>
              </article>
            ))}
          </div>
        </section>

        <section id="obp-calculator" className="kk-obp-section">
          <div className="kk-obp-section-head">
            <span>OBP Hesaplama Aracı</span>
            <h2>6, 7 ve 8. sınıf puanlarını gir, ortalamanı hemen gör</h2>
            <p>Aşağıdaki üç alana yıl sonu başarı puanlarını gir. Her input 0 ile 100 arasında değer kabul eder.</p>
          </div>

          <div className="kk-obp-calculator-grid">
            <div className="kk-obp-calculator-panel kk-obp-light-card">
              <div className="kk-obp-input-grid">
                {[
                  { key: "grade6", label: "6. Sınıf Yıl Sonu Başarı Puanı" },
                  { key: "grade7", label: "7. Sınıf Yıl Sonu Başarı Puanı" },
                  { key: "grade8", label: "8. Sınıf Yıl Sonu Başarı Puanı" },
                ].map((field) => (
                  <label key={field.key} className="kk-obp-input-card">
                    <span>{field.label}</span>
                    <input
                      type="number"
                      inputMode="decimal"
                      min="0"
                      max="100"
                      step="0.1"
                      placeholder="0 - 100"
                      value={scores[field.key]}
                      onChange={(event) => setScores((current) => ({ ...current, [field.key]: event.target.value }))}
                    />
                  </label>
                ))}
              </div>

              <div className="kk-obp-calculator-meta">
                <div>
                  <span>Formül</span>
                  <strong>OBP = (6. sınıf YBP + 7. sınıf YBP + 8. sınıf YBP) / 3</strong>
                </div>
                <div>
                  <span>Örnek</span>
                  <strong>85 + 90 + 95 = 270, ardından 270 / 3 = 90,0000</strong>
                </div>
              </div>

              <button
                type="button"
                className="kk-obp-primary kk-obp-primary-wide"
                disabled={!allFilled}
                onClick={handleCalculate}
              >
                OBP'yi Hesapla
              </button>
            </div>

            <aside className={`kk-obp-result-panel kk-obp-light-card ${hasCalculated ? "is-visible" : ""}`}>
              <div className="kk-obp-result-head">
                <span>Sonuç kartı</span>
                <strong>{hasCalculated ? "Tahmini OBP Puanın" : "Önce puanlarını gir"}</strong>
                <p>{hasCalculated ? "Bu puan, 6, 7 ve 8. sınıf yıl sonu başarı puanlarının aritmetik ortalamasıdır." : "Hesaplama sonrası sonuç kartı burada görünür."}</p>
              </div>

              <div className="kk-obp-ring-wrap">
                <div
                  className="kk-obp-ring"
                  style={{ background: `conic-gradient(#facc15 0 ${animatedProgress}%, rgba(255,255,255,0.12) ${animatedProgress}% 100%)` }}
                >
                  <div className="kk-obp-ring-center">
                    <span>Tahmini OBP</span>
                    <strong>{hasCalculated ? formatDecimal(computed.average, 4) : "--"}</strong>
                  </div>
                </div>
              </div>

              <div className="kk-obp-result-stats">
                <div>
                  <span>Toplam</span>
                  <strong>{hasCalculated ? formatDecimal(computed.total, 4) : "--"}</strong>
                </div>
                <div>
                  <span>Ortalama</span>
                  <strong>{hasCalculated ? formatDecimal(computed.average, 4) : "--"}</strong>
                </div>
                <div>
                  <span>8. sınıf</span>
                  <strong>{hasCalculated ? formatDecimal(computed.grade8, 4) : "--"}</strong>
                </div>
              </div>

              {hasCalculated ? (
                <>
                  <div className={`kk-obp-level-card tone-${level.tone}`}>
                    <span>{level.badge}</span>
                    <h3>{level.label}</h3>
                    <p>{level.description}</p>
                  </div>
                  <div className="kk-obp-derslit-card">
                    <div className="kk-obp-derslit-head"><Sparkles size={16} /> Derslit AI Tavsiyesi</div>
                    <p>{recommendation}</p>
                  </div>
                </>
              ) : null}
            </aside>
          </div>
        </section>

        <section className="kk-obp-section">
          <div className="kk-obp-section-head">
            <span>Bilgilendirme</span>
            <h2>LGS 2027 için OBP hakkında bilinmesi gerekenler</h2>
            <p>Bu bölüm, öğrenciler ve veliler için OBP’nin LGS sürecindeki rolünü sade ve güvenilir bir dille açıklar.</p>
          </div>

          <div className="kk-obp-faq-grid">
            {infoPanels.map((item) => (
              <article key={item.title} className="kk-obp-faq-item kk-obp-light-card">
                <div className="kk-obp-faq-icon"><Check size={18} /></div>
                <div>
                  <h3>{item.title}</h3>
                  <p>{item.body}</p>
                </div>
              </article>
            ))}
          </div>

          <article className="kk-obp-article kk-obp-light-card">
            <h3>OBP Nedir?</h3>
            <p>
              OBP, öğrencinin 6, 7 ve 8. sınıfta elde ettiği yıl sonu başarı puanlarının genel görünümünü anlamaya yardımcı olan ortalama değerdir. Öğrenciler ve veliler genelde OBP’yi, lise tercih sürecinde başarı durumunu daha net görmek için takip eder.
            </p>

            <h3>OBP Nasıl Hesaplanır?</h3>
            <p>
              Bu araçta formül şöyledir: 6. sınıf yıl sonu başarı puanı + 7. sınıf yıl sonu başarı puanı + 8. sınıf yıl sonu başarı puanı toplanır ve sonuç 3’e bölünür. Örneğin 85, 90 ve 95 girildiğinde toplam 270 olur; 270 / 3 işlemi sonucunda 90,0000 değeri görülür.
            </p>

            <h3>OBP LGS Puanına Eklenir mi?</h3>
            <p>
              Hayır. OBP merkezi LGS puanına doğrudan eklenmez. Merkezi LGS puanı sınavdaki doğru ve yanlışlara göre hesaplanır. Ancak OBP’nin değeri özellikle yerel yerleştirmelerde ve puan eşitliği durumlarında ortaya çıkar.
            </p>

            <h3>OBP Lise Tercihlerinde Ne İşe Yarar?</h3>
            <p>
              OBP özellikle sınavsız yerel yerleştirmelerde önemlidir. Aynı zamanda merkezi yerleştirmede LGS puanı eşit olan öğrenciler arasında öncelik belirlemede kullanılabilir. Bu yüzden öğrencinin sadece sınav performansı değil, okul içindeki düzenli başarısı da izlenir.
            </p>

            <h3>6, 7 ve 8. Sınıf Notları OBP’yi Nasıl Etkiler?</h3>
            <p>
              Bu üç sınıfın notları birlikte değerlendirildiği için tek bir yılın sonucu tüm tabloyu tek başına belirlemez. Dengeli bir yükseliş, daha güçlü bir OBP görünümü oluşturur. Özellikle 8. sınıf notu, öğrencinin sınav yılı içindeki düzenini gösterdiği için dikkatle takip edilir.
            </p>
          </article>

          <div className="kk-obp-cta-card kk-obp-light-card">
            <div>
              <span className="kk-obp-cta-kicker">KonuKazan</span>
              <h3>LGS’ye daha planlı hazırlan</h3>
              <p>KonuKazan; Derslit AI, günlük çalışma planı, XP sistemi, seri takibi, ligler, konu videoları ve testlerle LGS hazırlığını daha düzenli hale getirir.</p>
            </div>
            <button type="button" className="kk-obp-primary" onClick={() => navigate("/register")}>KonuKazan’a Başla</button>
          </div>

          <div className="kk-obp-faq-grid kk-obp-footer-facts">
            {[
              "OBP Nedir?",
              "OBP Nasıl Hesaplanır?",
              "OBP LGS Puanına Eklenir mi?",
              "OBP Lise Tercihlerinde Ne İşe Yarar?",
              "6, 7 ve 8. Sınıf Notları OBP’yi Nasıl Etkiler?",
            ].map((title) => (
              <article key={title} className="kk-obp-faq-item kk-obp-light-card">
                <div className="kk-obp-faq-icon"><FileText size={18} /></div>
                <div>
                  <h3>{title}</h3>
                  <p>Bu başlık, sayfadaki açıklama bölümünde öğrenci ve veli için sade biçimde ele alınır.</p>
                </div>
              </article>
            ))}
          </div>

          <p className="kk-obp-warning">
            Bu araç bilgilendirme amaçlı tahmini hesaplama yapar. Resmi yerleştirme süreçlerinde MEB tarafından açıklanan güncel kılavuzlar esas alınır.
          </p>
        </section>
        </>
        ) : (
        <>
        <section id="kk-preferences" className="kk-obp-section">
          <div className="kk-obp-section-head">
            <span>Tercihlerim</span>
            <h2>Tum illerde okul ara, filtrele ve tercih listeni sırala</h2>
            <p>Tum il, ilce, okul turu, program ve dil alanlarinda arama yap. Sonuclar cihazinda saklanir ve mobilde de duzenlenir.</p>
          </div>

          <div className="kk-preference-layout">
            <aside className="kk-preference-sidebar">
              <section className="kk-preference-summary kk-obp-light-card">
                <div className="kk-preference-panel-head">
                  <strong>Hedefine ne kadar yakin?</strong>
                  <span>{preferenceSchools.length} tercih</span>
                </div>
                <div className="kk-preference-score-block">
                  <span>Giris puanin</span>
                  <strong>{formatDecimal(filters.score, 4)}</strong>
                  <p>Bu puan yerel yerlestirmede dogrudan eklenmez; esitlik senaryolarinda ve tercih riskini okumada yardimci olur.</p>
                </div>
                <div className="kk-preference-summary-list">
                  {preferenceSummarySchools.length ? preferenceSummarySchools.map((school, index) => {
                    const analysis = estimateAdmissionChance(filters.score, school);
                    return (
                      <div key={school.id} className="kk-preference-summary-item">
                        <div>
                          <span>TERCIH {index + 1}</span>
                          <strong>{school.okul_adi}</strong>
                        </div>
                        <div className={`kk-preference-badge is-${analysis.tone}`}>%{analysis.chance}</div>
                      </div>
                    );
                  }) : (
                    <p className="kk-preference-empty">Okul ekledikce burada tercih riskini toplu gorursun.</p>
                  )}
                </div>
                {preferenceSchools.length ? (
                  <div className="kk-preference-sidebar-stats">
                    <div>
                      <span>Ortalama taban</span>
                      <strong>{formatDecimal(averagePreferencePoint, 4)}</strong>
                    </div>
                    <div>
                      <span>Liste</span>
                      <strong>{preferenceSchools.length} okul</strong>
                    </div>
                  </div>
                ) : null}
              </section>

              <section className="kk-preference-list kk-obp-light-card">
                <div className="kk-preference-panel-head">
                  <strong>Tercih Listem</strong>
                  <span>Surukle birak</span>
                </div>
                {preferenceSchools.length ? (
                  <div className="kk-preference-ranked">
                    {preferenceSchools.map((school, index) => (
                      <div
                        key={school.id}
                        draggable
                        onDragStart={() => setDraggedSchoolId(school.id)}
                        onDragOver={(event) => event.preventDefault()}
                        onDrop={() => {
                          if (!draggedSchoolId || draggedSchoolId === school.id) return;
                          const fromIndex = preferenceList.indexOf(draggedSchoolId);
                          const toIndex = preferenceList.indexOf(school.id);
                          if (fromIndex < 0 || toIndex < 0) return;
                          setPreferenceList(moveItem(preferenceList, fromIndex, toIndex));
                          setDraggedSchoolId("");
                        }}
                        className="kk-preference-rank-item"
                      >
                        <div className="kk-preference-rank-order">{index + 1}</div>
                        <div className="kk-preference-rank-copy">
                          <strong>{school.okul_adi}</strong>
                          <span>{school.il} · {school.ilce} · {school.okul_turu}</span>
                        </div>
                        <GripVertical size={18} className="kk-preference-grip" />
                        <button type="button" className="kk-preference-remove" onClick={() => removeSchoolFromPreferences(school.id)}>Sil</button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="kk-preference-empty">Henuz okul eklenmedi. Tablodan okul secerek kendi tercih sirani olustur.</p>
                )}
              </section>
            </aside>

            <div className="kk-preference-main">
              <section className="kk-preference-filters kk-obp-light-card">
                <div className="kk-preference-panel-head">
                  <strong><Filter size={16} /> Tercih Robotu</strong>
                  <span>{filteredSchools.length.toLocaleString("tr-TR")} sonuc bulundu</span>
                </div>

                <div className="kk-preference-filters-grid">
                  <label className="kk-preference-field">
                    <span>LGS Puanin</span>
                    <div className="kk-preference-score-input">
                      <input
                        type="range"
                        min="100"
                        max="500"
                        step="1"
                        value={filters.score}
                        onChange={(event) => updatePreferenceFilters((current) => ({ ...current, score: Number(event.target.value) }))}
                      />
                      <strong>{filters.score}</strong>
                    </div>
                  </label>

                  <label className="kk-preference-field">
                    <span>Okul veya Kod Ara</span>
                    <div className="kk-preference-search">
                      <Search size={16} />
                      <input
                        type="text"
                        placeholder="Okul adi veya okul kodu"
                        value={filters.query}
                        onChange={(event) => updatePreferenceFilters((current) => ({ ...current, query: event.target.value }))}
                      />
                    </div>
                  </label>

                  <label className="kk-preference-field">
                    <span>Il Sec</span>
                    <select value={filters.province} onChange={(event) => updatePreferenceFilters((current) => ({ ...current, province: event.target.value, district: "", program: "", language: "", types: [] }))}>
                      <option value="">Tum iller</option>
                      {provinceOptions.map((item) => <option key={item} value={item}>{item}</option>)}
                    </select>
                  </label>

                  <label className="kk-preference-field">
                    <span>Ilce Sec</span>
                    <select value={activeDistrict} onChange={(event) => updatePreferenceFilters((current) => ({ ...current, district: event.target.value, program: "", language: "", types: [] }))}>
                      <option value="">Tum ilceler</option>
                      {districtOptions.map((item) => <option key={item} value={item}>{item}</option>)}
                    </select>
                  </label>

                  <label className="kk-preference-field">
                    <span>Okul Turu</span>
                    <select value={filters.types[0] || ""} onChange={(event) => updatePreferenceFilters((current) => ({ ...current, types: event.target.value ? [event.target.value] : [] }))}>
                      <option value="">Tum okul turleri</option>
                      {schoolTypeOptions.map((item) => <option key={item} value={item}>{item}</option>)}
                    </select>
                  </label>

                  <label className="kk-preference-field">
                    <span>Program Adi</span>
                    <select value={filters.program} onChange={(event) => updatePreferenceFilters((current) => ({ ...current, program: event.target.value }))}>
                      <option value="">Tum programlar</option>
                      {programOptions.map((item) => <option key={item} value={item}>{item}</option>)}
                    </select>
                  </label>

                  <label className="kk-preference-field">
                    <span>Dil</span>
                    <select value={filters.language} onChange={(event) => updatePreferenceFilters((current) => ({ ...current, language: event.target.value }))}>
                      <option value="">Tum diller</option>
                      {languageOptions.map((item) => <option key={item} value={item}>{item}</option>)}
                    </select>
                  </label>

                  <div className="kk-preference-field">
                    <span>Taban Puani</span>
                    <div className="kk-preference-range-grid">
                      <input type="number" min="0" max="500" value={filters.minPoint} onChange={(event) => updatePreferenceFilters((current) => ({ ...current, minPoint: Number(event.target.value || 0) }))} />
                      <input type="number" min="0" max="500" value={filters.maxPoint} onChange={(event) => updatePreferenceFilters((current) => ({ ...current, maxPoint: Number(event.target.value || 0) }))} />
                    </div>
                  </div>

                  <div className="kk-preference-field">
                    <span>Yuzdelik Dilim</span>
                    <div className="kk-preference-range-grid">
                      <input type="number" min="0" max="100" step="0.01" value={filters.minPercentile} onChange={(event) => updatePreferenceFilters((current) => ({ ...current, minPercentile: Number(event.target.value || 0) }))} />
                      <input type="number" min="0" max="100" step="0.01" value={filters.maxPercentile} onChange={(event) => updatePreferenceFilters((current) => ({ ...current, maxPercentile: Number(event.target.value || 0) }))} />
                    </div>
                  </div>
                </div>

                <div className="kk-preference-type-list">
                  {schoolTypeOptions.slice(0, 8).map((type) => (
                    <label key={type} className={`kk-preference-check ${filters.types.includes(type) ? "is-active" : ""}`}>
                      <input type="checkbox" checked={filters.types.includes(type)} onChange={() => toggleType(type)} />
                      <span>{type}</span>
                    </label>
                  ))}
                </div>

                <div className="kk-preference-toolbar">
                  <button type="button" className="kk-obp-secondary" onClick={resetPreferenceFilters}>
                    <RotateCcw size={16} /> Filtreleri Temizle
                  </button>
                  <div className="kk-preference-ai-inline">
                    <Sparkles size={16} />
                    <span>Derslit AI risk analizi puanin ile taban puani birlikte degerlendirir.</span>
                  </div>
                </div>
              </section>

              <section className="kk-preference-results kk-obp-light-card">
                <div className="kk-preference-table-head">
                  <strong>Sonuclar</strong>
                  <span>Sayfa {currentPreferencePage} / {totalPreferencePages}</span>
                </div>

                <div className="kk-preference-table-wrap">
                  <table className="kk-preference-table">
                    <thead>
                      <tr>
                        <th />
                        <th>No</th>
                        <th>Sehir</th>
                        <th>Ilce</th>
                        <th>Okul Adi</th>
                        <th>Okul Turu</th>
                        <th>Program</th>
                        <th>Dil</th>
                        <th>Taban Puani</th>
                        <th>Yuzdelik</th>
                        <th>Kontenjan</th>
                        <th>Derslit AI</th>
                      </tr>
                    </thead>
                    <tbody>
                      {pagedSchools.map((school, index) => {
                        const rowNumber = (currentPreferencePage - 1) * PREFERENCE_PAGE_SIZE + index + 1;
                        const analysis = estimateAdmissionChance(filters.score, school);
                        const added = preferenceList.includes(school.id);
                        return (
                          <tr key={school.id}>
                            <td>
                              <button type="button" className="kk-preference-row-add" disabled={added} onClick={() => addSchoolToPreferences(school.id)} aria-label={`${school.okul_adi} okulunu tercih listesine ekle`}>
                                {added ? <Check size={15} /> : <Plus size={15} />}
                              </button>
                            </td>
                            <td>{rowNumber}</td>
                            <td>{school.il}</td>
                            <td>{school.ilce}</td>
                            <td>
                              <div className="kk-preference-school-cell">
                                <strong>{school.okul_adi}</strong>
                                <span>Kod: {school.okul_kodu}</span>
                              </div>
                            </td>
                            <td>{school.okul_turu}</td>
                            <td>{school.program_adi}</td>
                            <td>{school.dil || "-"}</td>
                            <td>{formatDecimal(school.taban_puan, 4)}</td>
                            <td>% {formatDecimal(school.clean_percentile, 2)}</td>
                            <td>{school.kontenjan || "-"}</td>
                            <td>
                              <div className={`kk-preference-table-ai is-${analysis.tone}`}>
                                <strong>%{analysis.chance}</strong>
                                <span>{analysis.summary}</span>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                <div className="kk-preference-pagination">
                  <button type="button" className="kk-preference-page-button" disabled={currentPreferencePage === 1} onClick={() => setPreferencePage((current) => Math.max(1, current - 1))}>
                    Onceki
                  </button>
                  {Array.from({ length: Math.min(5, totalPreferencePages) }, (_, index) => {
                    const startPage = Math.min(Math.max(1, currentPreferencePage - 2), Math.max(1, totalPreferencePages - 4));
                    const pageNumber = startPage + index;
                    if (pageNumber > totalPreferencePages) return null;
                    return (
                      <button
                        key={pageNumber}
                        type="button"
                        className={`kk-preference-page-button ${pageNumber === currentPreferencePage ? "is-active" : ""}`}
                        onClick={() => setPreferencePage(pageNumber)}
                      >
                        {pageNumber}
                      </button>
                    );
                  })}
                  <button type="button" className="kk-preference-page-button" disabled={currentPreferencePage === totalPreferencePages} onClick={() => setPreferencePage((current) => Math.min(totalPreferencePages, current + 1))}>
                    Sonraki
                  </button>
                </div>
              </section>
            </div>
          </div>
        </section>
        </>
        )}
      </div>
    </section>
  );
}

export function ExamsPage() {
  const game = useGame();
  const navigate = useNavigate();
  const [clock, setClock] = useState(() => Date.now());
  const activeExam = getActiveWeeklyExam();
  const attempt = game.state.weeklyExamAttempts?.[activeExam.id];
  const pastExams = getPastWeeklyExams(4);
  const remaining = Math.max(0, Math.floor((new Date(activeExam.endAt).getTime() - clock) / 1000));
  const status = weeklyExamStatus(activeExam, attempt);
  const lastResult = game.state.examResults?.[0] || attempt;
  const leaderboard = buildExamLeaderboard(lastResult, game.state);
  const currentRank = leaderboard.find((item) => item.isCurrentUser);

  useEffect(() => {
    const timer = window.setInterval(() => setClock(Date.now()), 60000);
    return () => window.clearInterval(timer);
  }, []);

  return (
    <section className="page-enter space-y-5">
      <div className="relative overflow-hidden rounded-[2.4rem] bg-gradient-to-br from-slate-950 via-indigo-950 to-violet-700 p-6 text-white shadow-2xl shadow-indigo-950/25">
        <div className="absolute -right-20 -top-24 h-64 w-64 rounded-full bg-violet-300/15 blur-3xl" />
        <div className="relative z-10 grid gap-6 xl:grid-cols-[minmax(0,1fr)_24rem] xl:items-center">
          <div>
            <p className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/12 px-4 py-2 text-sm font-black"><ClipboardList size={17} /> KonuKazan LGS Denemesi</p>
            <h1 className="mt-4 text-4xl font-black leading-tight md:text-5xl">Haftalık LGS Denemeleri</h1>
            <p className="mt-3 max-w-2xl font-bold leading-7 text-white/78">Her hafta MEB tarzı deneme çöz, sonucunu gör, sıralamada yerini al.</p>
            <div className="mt-5 flex flex-wrap gap-2">
              <span className="rounded-2xl bg-emerald-400/18 px-4 py-3 font-black text-emerald-100">{formatLongDuration(remaining)}</span>
              <span className="rounded-2xl bg-white/12 px-4 py-3 font-black">{activeExam.totalQuestions} soru · 155 dakika</span>
            </div>
          </div>
          <div className="rounded-[2rem] border border-white/15 bg-white/10 p-5 backdrop-blur-xl">
            <p className="text-sm font-black text-violet-100/80">Aktif sınav</p>
            <h2 className="mt-2 text-2xl font-black">{activeExam.title}</h2>
            <p className="mt-2 text-sm font-bold text-white/72">{formatExamDate(activeExam.startAt)} - {formatExamDate(activeExam.endAt)}</p>
            <div className="mt-4 grid grid-cols-2 gap-2">
              <ExamMini label="Katılımcı" value={activeExam.participantCount} />
              <ExamMini label="Durum" value={status} />
            </div>
            <PrimaryButton onClick={() => navigate(attempt?.status === "submitted" ? `/app/exam/${activeExam.id}/result` : `/app/exam/${activeExam.id}`)} className="mt-5 w-full">
              {attempt?.status === "submitted" ? "Sonucu gör" : attempt?.status === "started" ? "Devam et" : "Başla"}
            </PrimaryButton>
          </div>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
        {[
          ["Bu haftanın denemesi", activeExam.title, "Tam LGS denemesi ve resmi haftalık sıralama."],
          ["Geçmiş denemeler", `${pastExams.length} kayıt`, "Kapalı sınavları sonuç ve rapor olarak incele."],
          ["Sıralama", currentRank ? `${currentRank.rank}. sıra` : "Henüz yok", "Puan, net ve süreye göre haftalık liste."],
          ["Raporlarım", lastResult ? `${lastResult.scoreEstimated || 0} puan` : "Sonuç yok", "Deneme netleri raporlara işlenir."],
          ["Sınav kuralları", "1 resmi katılım", "Teslimden sonra cevap değişmez."],
        ].map(([title, value, detail]) => (
          <div key={title} className="premium-card rounded-[2rem] p-5">
            <p className="text-sm font-black text-indigo-600">{title}</p>
            <h3 className="mt-2 text-2xl font-black text-slate-900">{value}</h3>
            <p className="mt-2 text-sm font-bold leading-6 text-slate-500">{detail}</p>
          </div>
        ))}
      </div>

      <LgsScoreCalculator lastResult={lastResult} />

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_24rem]">
        <div className="premium-card rounded-[2rem] p-5">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-2xl font-black text-slate-900">Geçmiş denemeler</h2>
              <p className="mt-1 font-bold text-slate-500">Sınav kapanınca final sıralama netleşir.</p>
            </div>
            <GhostButton onClick={() => navigate(`/app/exam/${activeExam.id}/leaderboard`)}>Sıralamayı gör</GhostButton>
          </div>
          <div className="mt-4 grid gap-3">
            {pastExams.map((exam) => (
              <div key={exam.id} className="rounded-3xl border border-white/70 bg-white/72 p-4 shadow-inner backdrop-blur">
                <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                  <div>
                    <p className="font-black text-slate-900">{exam.title}</p>
                    <p className="text-sm font-bold text-slate-500">{formatExamDate(exam.startAt)} - {formatExamDate(exam.endAt)}</p>
                  </div>
                  <span className="rounded-2xl bg-slate-100 px-3 py-2 text-sm font-black text-slate-700">Kapandı</span>
                </div>
              </div>
            ))}
          </div>
        </div>
        <div className="premium-card rounded-[2rem] p-5">
          <h2 className="text-2xl font-black text-slate-900">Senin sıran</h2>
          <p className="mt-2 font-bold leading-7 text-slate-500">
            {currentRank ? `${studentDisplayName(game.state)}, bu hafta ${currentRank.score} puanla ${currentRank.rank}. sıradasın.` : "Bu haftaki resmi sıralama için tam denemeyi teslim et."}
          </p>
          <div className="mt-4 space-y-2">
            {leaderboard.slice(0, 5).map((row) => <LeaderboardRow key={row.username} row={row} compact />)}
          </div>
        </div>
      </div>
    </section>
  );
}

function ExamMini({ label, value }) {
  return (
    <div className="rounded-2xl bg-white/12 p-3">
      <p className="text-xs font-black text-white/60">{label}</p>
      <p className="mt-1 font-black text-white">{value}</p>
    </div>
  );
}

export function WeeklyExamPage() {
  const game = useGame();
  const navigate = useNavigate();
  const { examId } = useParams();
  const [sessionType, setSessionType] = useState("full");
  const exam = useMemo(() => ({ ...getActiveWeeklyExam(), id: examId || getActiveWeeklyExam().id }), [examId]);
  const existingResult = game.state.weeklyExamAttempts?.[exam.id];
  const storageKey = examStorageKey(game.state.userId || game.state.username, exam.id, sessionType);
  const [session, setSession] = useState(() => {
    try {
      const stored = localStorage.getItem(storageKey);
      return stored ? JSON.parse(stored) : null;
    } catch {
      return null;
    }
  });
  const [lockedQuestionIds, setLockedQuestionIds] = useState([]);
  const questions = useMemo(() => buildWeeklyExamQuestions(exam.id, session?.sessionType || sessionType, game.state.grade, lockedQuestionIds), [exam.id, game.state.grade, lockedQuestionIds, session?.sessionType, sessionType]);
  const activeSessionType = session?.sessionType || sessionType;
  const duration = lgsSessions[activeSessionType]?.durationSeconds || lgsSessions.full.durationSeconds;
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState(session?.answers || {});
  const [marked, setMarked] = useState(session?.marked || {});
  const [now, setNow] = useState(Date.now());
  const [confirmSubmit, setConfirmSubmit] = useState(false);
  const [feedbackQuestion, setFeedbackQuestion] = useState(null);
  const [notice, setNotice] = useState("");
  const [starting, setStarting] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const startedAt = session?.startedAt;
  const elapsed = startedAt ? Math.floor((now - new Date(startedAt).getTime()) / 1000) : 0;
  const remaining = Math.max(0, duration - elapsed);
  const currentQuestion = questions[currentIndex] || questions[0];
  const closed = Date.now() > new Date(exam.endAt).getTime();

  useEffect(() => {
    let active = true;
    fetchOfficialExamDefinition(exam.id)
      .then((definition) => {
        if (active && definition?.questionIds?.length) setLockedQuestionIds(definition.questionIds);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [exam.id]);

  useEffect(() => {
    let active = true;
    fetchOfficialExamResult(game.state, { exam, questions })
      .then((response) => {
        if (!active) return;
        if (response?.result) {
          game.mergeExamResult?.({ ...response.result, remoteSaved: true });
          navigate(`/app/exam/${exam.id}/result`, { replace: true });
          return;
        }
        if (response?.attempt?.status === "started" && !session) {
          const next = {
            id: response.attempt.id,
            attemptId: response.attempt.id,
            examId: exam.id,
            sessionType: response.attempt.session_type || "full",
            status: "started",
            startedAt: response.attempt.started_at,
            answers: {},
            marked: {},
            remote: true,
          };
          setSessionType(next.sessionType);
          setSession(next);
          setAnswers({});
          setMarked({});
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [exam.id, game.state.userId]);

  useEffect(() => {
    if (!session || existingResult?.status === "submitted") return undefined;
    const payload = { ...session, answers, marked, updatedAt: new Date().toISOString() };
    localStorage.setItem(storageKey, JSON.stringify(payload));
    return undefined;
  }, [answers, marked, session, storageKey, existingResult]);

  useEffect(() => {
    if (!session || existingResult?.status === "submitted") return undefined;
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [session, existingResult]);

  useEffect(() => {
    if (session && remaining <= 0 && existingResult?.status !== "submitted") submitExam("Süre doldu. Sınavın otomatik teslim edildi.");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [remaining, session, existingResult]);

  async function start() {
    if (closed) {
      setNotice("Bu haftalık sınav kapandı. Yeni katılım yapılamaz.");
      return;
    }
    if (existingResult?.status === "submitted") {
      navigate(`/app/exam/${exam.id}/result`);
      return;
    }
    setStarting(true);
    let remote;
    try {
      remote = await startOfficialExamAttempt(game.state, { exam, sessionType, questions });
    } catch {
      setStarting(false);
      setNotice("Sınav başlatılamadı. Birazdan tekrar dene.");
      return;
    }
    if (remote?.alreadySubmitted) {
      const saved = await fetchOfficialExamResult(game.state, { exam, questions }).catch(() => null);
      if (saved?.result) game.mergeExamResult?.({ ...saved.result, remoteSaved: true });
      navigate(`/app/exam/${exam.id}/result`);
      return;
    }
    const remoteAttempt = remote?.attempt;
    const next = {
      id: remoteAttempt?.id || `session-${exam.id}-${Date.now()}`,
      attemptId: remoteAttempt?.id || null,
      examId: exam.id,
      sessionType: remoteAttempt?.session_type || sessionType,
      status: "started",
      startedAt: remoteAttempt?.started_at || new Date().toISOString(),
      answers: {},
      marked: {},
      remote: Boolean(remoteAttempt),
    };
    setSession(next);
    setAnswers({});
    setMarked({});
    localStorage.setItem(storageKey, JSON.stringify(next));
    setStarting(false);
  }

  async function submitExam(message = "") {
    if (!session || existingResult?.status === "submitted" || submitting) return;
    setSubmitting(true);
    const submittedAt = new Date().toISOString();
    const result = calculateExamResult({
      exam,
      questions,
      answers,
      marked,
      startedAt: session.startedAt,
      submittedAt,
      sessionType: activeSessionType,
      user: game.state,
    });
    const saved = await submitOfficialExamAttempt(game.state, { exam, result: { ...result, attemptId: session.attemptId }, questions }).catch(() => null);
    if (saved?.ok && saved.result) {
      game.finishExam({ ...saved.result, remoteSaved: true });
      localStorage.removeItem(storageKey);
      if (message) sessionStorage.setItem(`exam-notice:${exam.id}`, message);
      navigate(`/app/exam/${exam.id}/result`);
      return;
    }
    if (session.remote) {
      setSubmitting(false);
      setConfirmSubmit(false);
      setNotice("Sonuç kaydedilemedi. Bağlantıyı kontrol edip tekrar teslim etmeyi dene.");
      return;
    }
    game.finishExam(result);
    localStorage.removeItem(storageKey);
    if (message) sessionStorage.setItem(`exam-notice:${exam.id}`, message);
    navigate(`/app/exam/${exam.id}/result`);
  }

  if (existingResult?.status === "submitted") return <NavigateToExamResult examId={exam.id} />;

  if (!session) {
    return (
      <section className="page-enter space-y-5">
        <PageTitle title={exam.title} subtitle="Sınava başladığında süre başlar. Teslimden sonra cevaplar değiştirilemez." />
        <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_24rem]">
          <div className="premium-card rounded-[2rem] p-6">
            <h2 className="text-2xl font-black text-slate-900">Sınav kuralları</h2>
            <div className="mt-4 grid gap-3">
              {["Sınava başladığında süre başlar.", "Süre bitince sınav otomatik teslim edilir.", "Teslimden sonra cevaplar değiştirilemez.", "Haftalık sıralama için yalnızca 1 kez resmi katılım yapabilirsin."].map((item) => (
                <div key={item} className="rounded-2xl bg-slate-50 p-4 font-bold text-slate-600 ring-1 ring-slate-100"><Check className="mr-2 inline text-emerald-600" size={18} /> {item}</div>
              ))}
            </div>
            {notice ? <p className="mt-4 rounded-2xl bg-rose-50 p-4 font-black text-rose-700">{notice}</p> : null}
          </div>
          <div className="premium-card rounded-[2rem] p-5">
            <h2 className="text-xl font-black text-slate-900">Oturum seç</h2>
            <div className="mt-4 grid gap-2">
              {Object.values(lgsSessions).map((item) => (
                <button key={item.id} type="button" onClick={() => setSessionType(item.id)} className={`rounded-2xl border p-4 text-left font-black ${sessionType === item.id ? "border-indigo-300 bg-indigo-50 text-indigo-700" : "border-white/70 bg-white/70 text-slate-700"}`}>
                  {item.label}
                  <span className="block text-sm font-bold opacity-70">{item.totalQuestions} soru · {Math.round(item.durationSeconds / 60)} dakika{item.official ? " · resmi sıralama" : ""}</span>
                </button>
              ))}
            </div>
            <PrimaryButton onClick={start} disabled={starting} className="mt-5 w-full">{starting ? "Başlatılıyor" : "Sınava başla"}</PrimaryButton>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="page-enter grid gap-5 xl:grid-cols-[minmax(0,1fr)_19rem]">
      <div className="space-y-4">
        <div className="sticky top-2 z-20 rounded-[1.6rem] border border-white/70 bg-white/88 p-4 shadow-xl shadow-indigo-950/10 backdrop-blur dark:border-white/10 dark:bg-indigo-900/82">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div>
              <p className="text-sm font-black text-indigo-600">{exam.title}</p>
              <h1 className="text-2xl font-black text-slate-900 dark:text-white">{lgsSessions[activeSessionType]?.label}</h1>
            </div>
            <div className={`inline-flex items-center gap-2 rounded-2xl px-4 py-3 font-black ${remaining < 600 ? "bg-orange-100 text-orange-700" : "bg-indigo-50 text-indigo-700"}`}><Clock size={18} /> {formatTimer(remaining)}</div>
          </div>
        </div>

        <div className="premium-card rounded-[2rem] p-5">
          {notice ? <p className="mb-4 rounded-2xl bg-rose-50 p-4 font-black text-rose-700">{notice}</p> : null}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="status-pill text-indigo-700">{currentIndex + 1}. soru · {currentQuestion.lesson} · {currentQuestion.topic}</span>
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => setFeedbackQuestion(currentQuestion)} className="button-pop rounded-2xl bg-rose-50 px-4 py-2 text-sm font-black text-rose-700">Soruyu bildir</button>
              <button type="button" onClick={() => setMarked((current) => ({ ...current, [currentQuestion.id]: !current[currentQuestion.id] }))} className="button-pop rounded-2xl bg-amber-50 px-4 py-2 text-sm font-black text-amber-700">
                {marked[currentQuestion.id] ? "İşareti kaldır" : "İşaretle"}
              </button>
            </div>
          </div>
          <h2 className="mt-5 whitespace-pre-line text-xl font-black leading-8 text-slate-900 dark:text-white">{currentQuestion.questionText}</h2>
          <div className="mt-5 grid gap-3">
            {currentQuestion.options.map((option, optionIndex) => {
              const selected = answers[currentQuestion.id] === option;
              return (
                <button key={option} type="button" onClick={() => setAnswers((current) => ({ ...current, [currentQuestion.id]: option }))} className={`button-pop rounded-2xl border-2 p-4 text-left font-black leading-6 ${selected ? "border-indigo-400 bg-indigo-50 text-indigo-700" : "border-white/80 bg-white/76 text-slate-800 dark:border-white/10 dark:bg-indigo-800 dark:text-slate-100"}`}>
                  <span className="mr-3 inline-grid h-8 w-8 place-items-center rounded-xl bg-slate-100 text-slate-700">{["A", "B", "C", "D"][optionIndex]}</span>{option}
                </button>
              );
            })}
          </div>
          <div className="mt-5 flex flex-wrap justify-between gap-3">
            <GhostButton onClick={() => setAnswers((current) => ({ ...current, [currentQuestion.id]: "" }))}>Temizle</GhostButton>
            <div className="flex gap-2">
              <GhostButton disabled={currentIndex === 0} onClick={() => setCurrentIndex((value) => Math.max(0, value - 1))}>Önceki</GhostButton>
              <PrimaryButton disabled={currentIndex >= questions.length - 1} onClick={() => setCurrentIndex((value) => Math.min(questions.length - 1, value + 1))}>Sonraki</PrimaryButton>
            </div>
          </div>
        </div>
      </div>
      <aside className="space-y-4">
        <div className="premium-card rounded-[2rem] p-4">
          <h2 className="text-xl font-black text-slate-900">Soru haritası</h2>
          <div className="mt-4 grid grid-cols-5 gap-2">
            {questions.map((question, index) => {
              const answered = Boolean(answers[question.id]);
              const isMarked = Boolean(marked[question.id]);
              const active = index === currentIndex;
              return (
                <button key={question.id} type="button" onClick={() => setCurrentIndex(index)} className={`h-10 rounded-xl text-sm font-black ${active ? "bg-indigo-600 text-white" : isMarked ? "bg-amber-100 text-amber-700" : answered ? "bg-emerald-100 text-emerald-700" : "bg-slate-100 text-slate-500"}`}>
                  {index + 1}
                </button>
              );
            })}
          </div>
          <div className="mt-4 grid grid-cols-2 gap-2 text-sm font-black text-slate-600">
            <span>Cevaplı: {Object.values(answers).filter(Boolean).length}</span>
            <span>Boş: {questions.length - Object.values(answers).filter(Boolean).length}</span>
            <span>İşaretli: {Object.values(marked).filter(Boolean).length}</span>
            <span>Süre: {formatTimer(remaining)}</span>
          </div>
        </div>
        <button type="button" disabled={submitting} onClick={() => setConfirmSubmit(true)} className="button-pop w-full rounded-3xl bg-gradient-to-r from-indigo-700 to-violet-500 px-5 py-4 font-black text-white shadow-xl shadow-indigo-500/20 disabled:cursor-not-allowed disabled:opacity-60">{submitting ? "Kaydediliyor" : "Teslim et"}</button>
      </aside>
      {confirmSubmit ? (
        <Modal title="Sınavı teslim et" confirmText={submitting ? "Kaydediliyor" : "Teslim et"} cancelText="Vazgeç" onConfirm={() => submitExam()} onCancel={() => setConfirmSubmit(false)}>
          <p className="font-bold text-slate-600">Cevaplarını teslim etmek istiyor musun? Teslimden sonra değişiklik yapamazsın.</p>
        </Modal>
      ) : null}
      {feedbackQuestion ? (
        <FeedbackModal
          question={feedbackQuestion}
          test={{ testType: "weekly_lgs_exam", currentQuestionIndex: currentIndex + 1, totalQuestions: questions.length }}
          game={game}
          onClose={() => setFeedbackQuestion(null)}
        />
      ) : null}
    </section>
  );
}

function NavigateToExamResult({ examId }) {
  const navigate = useNavigate();
  useEffect(() => {
    navigate(`/app/exam/${examId}/result`, { replace: true });
  }, [examId, navigate]);
  return null;
}

export function WeeklyExamResultPage() {
  const game = useGame();
  const navigate = useNavigate();
  const { examId } = useParams();
  const exam = useMemo(() => ({ ...getActiveWeeklyExam(), id: examId || getActiveWeeklyExam().id }), [examId]);
  const [lockedQuestionIds, setLockedQuestionIds] = useState([]);
  const questions = useMemo(() => buildWeeklyExamQuestions(exam.id, "full", game.state.grade, lockedQuestionIds), [exam.id, game.state.grade, lockedQuestionIds]);
  const [remoteResult, setRemoteResult] = useState(null);
  const [loadingResult, setLoadingResult] = useState(true);
  const result = remoteResult || game.state.weeklyExamAttempts?.[examId] || (game.state.lastExamResult?.examId === examId ? game.state.lastExamResult : null);
  const notice = sessionStorage.getItem(`exam-notice:${examId}`);
  const leaderboard = buildExamLeaderboard(result, game.state);
  const currentRank = leaderboard.find((item) => item.isCurrentUser);
  const printDate = result?.submittedAt || result?.startedAt || new Date(0).toISOString();

  useEffect(() => {
    let active = true;
    fetchOfficialExamDefinition(exam.id)
      .then((definition) => {
        if (active && definition?.questionIds?.length) setLockedQuestionIds(definition.questionIds);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [exam.id]);

  useEffect(() => {
    let active = true;
    fetchOfficialExamResult(game.state, { exam, questions })
      .then((response) => {
        if (!active) return;
        if (response?.result) {
          const next = { ...response.result, remoteSaved: true };
          setRemoteResult(next);
          game.mergeExamResult?.(next);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoadingResult(false);
      });
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [exam.id, game.state.userId, game.state.grade]);

  if (!result) return <section className="page-enter"><PageTitle title={loadingResult ? "Sınav sonucu yükleniyor" : "Sınav sonucu yok"} subtitle={loadingResult ? "Kayıtlı sonucun kontrol ediliyor." : "Bu sınav için kayıtlı sonucun yok. Sınava girerek sonucunu oluşturabilirsin."} /><PrimaryButton onClick={() => navigate("/app/exams")}>Sınavlara dön</PrimaryButton></section>;

  return (
    <section className="page-enter kk-exam-print-root space-y-5">
      <PageTitle title="Deneme sonucu" subtitle={result.message || "Bu puan KonuKazan LGS tahmini puanıdır; gerçek MEB sonucu değildir."} />
      <div className="kk-print-exam-heading hidden rounded-3xl border border-slate-200 bg-white p-5">
        <p className="text-sm font-black uppercase tracking-wide text-indigo-700">KonuKazan LGS Deneme Sonuç Raporu</p>
        <h1 className="mt-2 text-3xl font-black text-slate-900">{result.examTitle || "Haftalık deneme"}</h1>
        <p className="mt-1 font-bold text-slate-600">{studentDisplayName(game.state)} · {new Intl.DateTimeFormat("tr-TR", { dateStyle: "long", timeStyle: "short" }).format(new Date(printDate))}</p>
      </div>
      {notice ? <p className="rounded-3xl bg-orange-50 p-4 font-black text-orange-700">{notice}</p> : null}
      <div className="kk-print-only hidden rounded-3xl border border-slate-200 bg-white p-5">
        <div className="grid gap-3 sm:grid-cols-4">
          <ReportMetric label="Tahmini puan" value={result.scoreEstimated} />
          <ReportMetric label="Sıralama" value={currentRank ? `${currentRank.rank}/${leaderboard.length}` : "Geçici"} />
          <ReportMetric label="Toplam net" value={result.totalNet} />
          <ReportMetric label="Süre" value={formatTimer(result.durationUsed || 0)} />
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          <ReportMetric label="Doğru" value={result.correct} />
          <ReportMetric label="Yanlış" value={result.wrong} />
          <ReportMetric label="Boş" value={result.blank} />
        </div>
      </div>
      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_24rem]">
        <div className="relative overflow-hidden rounded-[2.2rem] bg-gradient-to-br from-slate-950 via-indigo-900 to-violet-600 p-6 text-white shadow-2xl shadow-indigo-950/25">
          <p className="text-sm font-black text-violet-100/80">KonuKazan LGS tahmini puanı</p>
          <h1 className="mt-2 text-6xl font-black">{result.scoreEstimated}</h1>
          <p className="mt-2 font-bold text-white/78">Final sıralama sınav kapanınca netleşir.</p>
          <div className="mt-5 grid grid-cols-2 gap-3 md:grid-cols-4">
            <ExamMini label="Net" value={result.totalNet} />
            <ExamMini label="Doğru" value={result.correct} />
            <ExamMini label="Yanlış" value={result.wrong} />
            <ExamMini label="Boş" value={result.blank} />
          </div>
        </div>
        <div className="premium-card rounded-[2rem] p-5">
          <h2 className="text-2xl font-black text-slate-900">Sıralama</h2>
          <p className="mt-2 font-bold text-slate-500">{currentRank ? `${currentRank.rank}. sıra · ${leaderboard.length} kişi içinde` : "Sıralama için sonuç bekleniyor."}</p>
          <div className="mt-4 grid grid-cols-2 gap-2">
            <ReportMetric label="Sözel net" value={result.verbalNet} />
            <ReportMetric label="Sayısal net" value={result.numericNet} />
            <ReportMetric label="Güçlü ders" value={result.strongestLesson} />
            <ReportMetric label="Zayıf ders" value={result.weakestLesson} />
          </div>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <div className="premium-card rounded-[2rem] p-5">
          <h2 className="text-2xl font-black text-slate-900">Ders ders sonuç</h2>
          <div className="mt-4 space-y-3">
            {result.byLesson.map((lesson) => (
              <div key={lesson.lesson} className="rounded-3xl border border-white/70 bg-white/72 p-4 shadow-inner">
                <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
                  <div>
                    <p className="font-black text-slate-900">{lesson.label || lesson.lesson}</p>
                    <p className="text-sm font-bold text-slate-500">{lesson.correct} doğru · {lesson.wrong} yanlış · {lesson.blank} boş</p>
                  </div>
                  <p className="text-xl font-black text-indigo-600">{lesson.net} net</p>
                </div>
              </div>
            ))}
          </div>
        </div>
        <div className="premium-card rounded-[2rem] p-5">
          <h2 className="text-2xl font-black text-slate-900">Derslit önerisi</h2>
          <p className="mt-2 font-bold leading-7 text-slate-500">En zayıf alanın {result.weakTopic}. 3 gün boyunca kısa tekrar, yanlış açıklaması ve benzer soru çözümü önerilir.</p>
          <div className="mt-4 grid gap-3">
            {["1. gün: En zayıf konudan kısa anlatım.", "2. gün: Yanlış seçenek nedenlerini incele.", "3. gün: Aynı konudan mini final çöz."].map((item) => <div key={item} className="rounded-2xl bg-indigo-50 p-4 font-black text-indigo-700">{item}</div>)}
          </div>
          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            <PrimaryButton onClick={() => navigate(`/app/coach?topic=${encodeURIComponent(result.weakTopic)}`)}>Derslit ile analiz et</PrimaryButton>
            <GhostButton onClick={() => navigate(`/app/exam/${result.examId}/leaderboard`)}>Sıralamayı gör</GhostButton>
            <GhostButton onClick={() => navigate("/app/wrongs")}>Yanlışlarıma git</GhostButton>
            <GhostButton onClick={() => window.print()}>PDF/rapor indir</GhostButton>
          </div>
        </div>
      </div>
      <div className="kk-print-only hidden rounded-3xl border border-slate-200 bg-white p-5">
        <h2 className="text-2xl font-black text-slate-900">Yanlış yapılan konular</h2>
        <div className="mt-3 grid gap-2">
          {(result.wrongQuestions || []).length ? result.wrongQuestions.slice(0, 12).map((wrong) => (
            <div key={`${wrong.questionId}-${wrong.yourAnswer}`} className="rounded-2xl border border-slate-200 p-3">
              <p className="font-black text-slate-900">{wrong.lesson} · {wrong.topic}</p>
              <p className="mt-1 text-sm font-bold text-slate-600">Cevabın: {wrong.yourAnswer || "Boş"} · Doğru cevap: {wrong.correctAnswer}</p>
            </div>
          )) : <p className="font-bold text-slate-600">Yanlış soru görünmüyor.</p>}
        </div>
      </div>
    </section>
  );
}

export function WeeklyExamLeaderboardPage() {
  const game = useGame();
  const navigate = useNavigate();
  const { examId } = useParams();
  const result = game.state.weeklyExamAttempts?.[examId] || game.state.lastExamResult;
  const [remoteRows, setRemoteRows] = useState([]);
  const [loadingRows, setLoadingRows] = useState(true);
  const rows = remoteRows.length ? remoteRows : buildExamLeaderboard(result, game.state);
  const currentRank = rows.find((item) => item.isCurrentUser);
  const podium = rows.slice(0, 3);

  useEffect(() => {
    let active = true;
    finalizeOfficialExamRankings(examId, game.state)
      .then((nextRows) => nextRows?.length ? nextRows : fetchOfficialExamLeaderboard(examId, game.state))
      .then((nextRows) => {
        if (active) setRemoteRows(nextRows || []);
      })
      .catch(() => {
        if (active) setRemoteRows([]);
      })
      .finally(() => {
        if (active) setLoadingRows(false);
      });
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [examId, game.state.userId]);

  return (
    <section className="page-enter space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button type="button" onClick={() => navigate("/app/exams")} className="button-pop inline-flex items-center gap-2 rounded-2xl border border-white/70 bg-white/82 px-4 py-3 text-sm font-black text-indigo-700 shadow-lg shadow-indigo-950/10 hover:bg-indigo-600 hover:text-white">
          ← Sınavlara dön
        </button>
        {result ? (
          <button type="button" onClick={() => navigate(`/app/exam/${result.examId}/result`)} className="button-pop rounded-2xl bg-indigo-900 px-4 py-3 text-sm font-black text-white shadow-lg shadow-slate-300/30">
            Sonuca dön
          </button>
        ) : null}
      </div>

      <div>
        <p className="text-sm font-black text-indigo-600">Sınavlar / Haftalık deneme sıralaması</p>
        <h1 className="mt-2 text-4xl font-black leading-tight text-slate-900 md:text-5xl dark:text-white">Haftalık deneme sıralaması</h1>
        <p className="mt-2 max-w-3xl font-bold leading-7 text-slate-500 dark:text-slate-300">Puan eşitse toplam net, süre ve yanlış sayısı dikkate alınır. E-posta bilgisi gösterilmez.</p>
      </div>

      <div className="premium-card rounded-[2rem] p-5">
        <div className="flex flex-col justify-between gap-3 md:flex-row md:items-center">
          <div>
            <h2 className="text-2xl font-black text-slate-900">Senin sıran</h2>
            <p className="mt-2 font-bold text-slate-500">{currentRank ? `${studentDisplayName(game.state)}, ${currentRank.score} puanla ${currentRank.rank}. sıradasın.` : "Bu sınavda henüz resmi sonucun yok."}</p>
          </div>
          {currentRank ? (
            <div className="grid grid-cols-3 gap-2 text-center">
              <ReportMetric label="Sıra" value={currentRank.rank} />
              <ReportMetric label="Puan" value={currentRank.score} />
              <ReportMetric label="Net" value={currentRank.net} />
            </div>
          ) : null}
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        {podium.map((row) => (
          <div key={`podium-${row.username}`} className={`rounded-[2rem] border p-5 shadow-lg ${row.rank === 1 ? "border-amber-200 bg-amber-50/80" : row.isCurrentUser ? "border-indigo-200 bg-indigo-50/80" : "border-white/70 bg-white/76"}`}>
            <div className="flex items-center gap-3">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-indigo-900 text-sm font-black text-white">{row.rank}</span>
              <span className="block h-14 w-14 shrink-0 overflow-hidden rounded-full ring-2 ring-white">
                <DefaultProfileIcon />
              </span>
              <div className="min-w-0">
                <p className="truncate text-lg font-black text-slate-900">{row.name}</p>
                <p className="truncate text-sm font-bold text-slate-500">@{row.username}</p>
              </div>
            </div>
            <div className="mt-4 grid grid-cols-3 gap-2 text-center">
              <div className="rounded-2xl bg-white/70 p-3"><p className="text-xs font-black text-slate-400">Puan</p><p className="font-black text-indigo-600">{row.score}</p></div>
              <div className="rounded-2xl bg-white/70 p-3"><p className="text-xs font-black text-slate-400">Net</p><p className="font-black text-slate-900">{row.net}</p></div>
              <div className="rounded-2xl bg-white/70 p-3"><p className="text-xs font-black text-slate-400">Süre</p><p className="font-black text-slate-900">{formatTimer(row.duration)}</p></div>
            </div>
          </div>
        ))}
      </div>

      <div className="premium-card rounded-[2rem] p-5">
        <div className="mb-4 flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
          <div>
            <h2 className="text-2xl font-black text-slate-900">Tam sıralama</h2>
            <p className="text-sm font-bold text-slate-500">Avatarlar ve metrikler kompakt tutulur; ana odak liste verisidir.</p>
          </div>
          <span className="w-fit rounded-2xl bg-indigo-50 px-4 py-2 text-sm font-black text-indigo-700">{loadingRows ? "Yükleniyor" : `${rows.length} öğrenci`}</span>
        </div>
        <div className="space-y-3">
          {rows.length ? rows.map((row) => <LeaderboardRow key={row.attemptId || row.username} row={row} />) : <p className="rounded-3xl bg-slate-50 p-4 font-bold text-slate-500">Bu sınav için henüz kayıtlı sıralama yok.</p>}
        </div>
      </div>
    </section>
  );
}

function LeaderboardRow({ row, compact = false }) {
  return (
    <div className={`rounded-3xl border p-3 ${row.isCurrentUser ? "border-indigo-200 bg-indigo-50" : "border-white/70 bg-white/72"}`}>
      <div className="grid grid-cols-[2.5rem_2.75rem_minmax(0,1fr)] items-center gap-3 sm:grid-cols-[2.5rem_2.75rem_minmax(0,1fr)_12rem]">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-indigo-900 text-sm font-black text-white">{row.rank}</span>
        <span className="block h-11 w-11 shrink-0 overflow-hidden rounded-full ring-2 ring-white">
          <DefaultProfileIcon />
        </span>
        <div className="min-w-0">
          <p className="truncate font-black text-slate-900">{row.name}</p>
          <p className="truncate text-sm font-bold text-slate-500">@{row.username}</p>
        </div>
        <div className="hidden min-w-[12rem] grid-cols-3 gap-x-3 text-right sm:grid">
          <p className="font-black text-indigo-600">{row.score}</p>
          {!compact ? <p className="font-black text-slate-700">{row.net}<span className="text-xs font-bold text-slate-500"> net</span></p> : <span />}
          {!compact ? <p className="text-xs font-bold text-slate-500">{formatTimer(row.duration)}</p> : <span />}
        </div>
      </div>
      <div className="mt-3 grid grid-cols-3 gap-2 text-center sm:hidden">
        <div className="rounded-2xl bg-white/70 p-2">
          <p className="text-[10px] font-black text-slate-400">Puan</p>
          <p className="text-sm font-black text-indigo-600">{row.score}</p>
        </div>
        {!compact ? (
          <div className="rounded-2xl bg-white/70 p-2">
            <p className="text-[10px] font-black text-slate-400">Net</p>
            <p className="text-sm font-black text-slate-700">{row.net}</p>
          </div>
        ) : null}
        {!compact ? (
          <div className="rounded-2xl bg-white/70 p-2">
            <p className="text-[10px] font-black text-slate-400">Süre</p>
            <p className="text-sm font-black text-slate-700">{formatTimer(row.duration)}</p>
          </div>
        ) : null}
      </div>
    </div>
  );
}

export function ExamPage() {
  const game = useGame();
  const navigate = useNavigate();
  const [lesson, setLesson] = useState("Türkçe");
  const [count, setCount] = useState("10");
  const [timed, setTimed] = useState("Süreli");
  const [exam, setExam] = useState(null);
  const [answers, setAnswers] = useState({});

  function startExam() {
    const selection = selectQuestions({ grade: game.state.grade, lesson, count, seed: `exam-${lesson}-${count}-${Date.now()}`, excludeIds: game.state.solvedQuestionIds || [] });
    setAnswers({});
    setExam({
      lesson,
      timed,
      questions: selection.questions,
      startedAt: Date.now(),
      minutes: timed === "Süreli" ? Number(count) : null,
    });
  }

  function finishExam() {
    const questions = exam.questions;
    const correct = questions.filter((question) => answers[question.id] === question.correctAnswer).length;
    const blank = questions.filter((question) => !answers[question.id]).length;
    const wrong = questions.length - correct - blank;
    const topicScores = questions.reduce((scores, question) => {
      const current = scores[question.topic] || { topicId: question.topicId, topic: question.topic, lesson: question.lesson, grade: question.grade, correct: 0, total: 0 };
      return {
        ...scores,
        [question.topic]: {
          topicId: question.topicId,
          topic: question.topic,
          lesson: question.lesson,
          grade: question.grade,
          correct: current.correct + (answers[question.id] === question.correctAnswer ? 1 : 0),
          total: current.total + 1,
        },
      };
    }, {});
    const weak = examWeakTopics({ topicScores })[0];
    const weakTopic = weak?.topic || questions[0]?.topic || "Tekrar";
    const result = {
      lesson: exam.lesson,
      total: questions.length,
      correct,
      wrong,
      blank,
      net: Number((correct - wrong / 3).toFixed(2)),
      weakTopic,
      weakTopicId: weak?.topicId || questions[0]?.topicId,
      topicScores,
      topicResults: Object.values(topicScores),
      timed: exam.timed,
      questionIds: questions.map((question) => question.id),
    };
    game.finishExam(result);
    navigate("/app/exam-results");
  }

  return (
    <section className="page-enter">
      <PageTitle title="LGS Deneme Modu" subtitle="Ders seç, soru sayısını ayarla ve süreli denemeye başla." />
      {!exam ? (
      <div className="premium-card rounded-[2rem] p-6">
        <div className="grid gap-3 md:grid-cols-3">
          <select value={lesson} onChange={(event) => setLesson(event.target.value)} className="glass-card rounded-2xl p-4 font-black"><option>Türkçe</option><option>Matematik</option><option>Fen Bilimleri</option><option>İnkılap Tarihi</option><option>İngilizce</option></select>
          <select value={count} onChange={(event) => setCount(event.target.value)} className="glass-card rounded-2xl p-4 font-black"><option value="10">10 soru</option><option value="20">20 soru</option><option value="40">40 soru</option></select>
          <select value={timed} onChange={(event) => setTimed(event.target.value)} className="glass-card rounded-2xl p-4 font-black"><option>Süreli</option><option>Süresiz</option></select>
        </div>
        <div className="mt-5 grid gap-3 md:grid-cols-3">
          <div className="rounded-3xl bg-indigo-50 p-4 font-black text-indigo-700">Net hesabı: doğru - yanlış/3</div>
          <div className="rounded-3xl bg-green-50 p-4 font-black text-green-700">Boş bırakma destekli</div>
          <div className="rounded-3xl bg-orange-50 p-4 font-black text-orange-700">Zayıf konu önerisi</div>
        </div>
        <PrimaryButton onClick={startExam} className="mt-6">Başlat</PrimaryButton>
      </div>
      ) : (
        <div className="space-y-4">
          <div className="game-hero rounded-[2rem] p-5 text-white">
            <div className="relative z-10 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
              <div>
                <h2 className="text-3xl font-black">{exam.lesson} denemesi</h2>
                <p className="font-bold text-white/78">{exam.questions.length} soru · {exam.timed} · İşaretlenen: {Object.keys(answers).length}</p>
              </div>
              <div className="rounded-2xl bg-white/18 px-4 py-3 font-black">{exam.minutes ? `${exam.minutes}:00 hedef süre` : "Süresiz odak"}</div>
            </div>
          </div>
          {exam.questions.map((question, questionIndex) => (
            <div key={question.id} className="premium-card rounded-[2rem] p-5">
              <p className="status-pill text-sm text-indigo-700">{questionIndex + 1}. soru · {question.grade} · {question.topic} · {question.difficulty}</p>
              <h3 className="mt-4 text-xl font-black">{question.questionText}</h3>
              <div className="mt-4 grid gap-3 md:grid-cols-2">
                {question.options.map((option) => (
                  <button key={option} onClick={() => setAnswers((current) => ({ ...current, [question.id]: option }))} className={`button-pop rounded-2xl border-2 p-4 text-left font-black ${answers[question.id] === option ? "border-indigo-400 bg-indigo-50 text-indigo-700" : "border-white/80 bg-white/72"}`}>{option}</button>
                ))}
              </div>
              <button onClick={() => setAnswers((current) => ({ ...current, [question.id]: "" }))} className="mt-3 text-sm font-black text-slate-500">Boş bırak</button>
            </div>
          ))}
          <PrimaryButton onClick={finishExam} className="w-full">Denemeyi Bitir</PrimaryButton>
        </div>
      )}
    </section>
  );
}

export function ExamResultsPage() {
  const game = useGame();
  const result = game.state.lastExamResult || {
    net: 0,
    correct: 0,
    wrong: 0,
    blank: 0,
    total: 0,
    weakTopic: "Henüz deneme yok",
    topicScores: {},
  };
  const weakTopics = examWeakTopics(result);
  const primaryWeak = weakTopics[0]?.topic || result.weakTopic;
  const secondaryWeak = weakTopics[1]?.topic;
  const sharpMessage = secondaryWeak
    ? `${result.lesson || "Denemede"} ${primaryWeak} ve ${secondaryWeak} seni düşürüyor. Önümüzdeki 3 gün bunları çalış.`
    : `${primaryWeak} seni düşürüyor. Önümüzdeki 3 gün bu konuya kısa tekrar ayır.`;
  return (
    <section className="page-enter">
      <PageTitle title="Deneme sonucu" subtitle="Netini gör, zayıf konuları yakala ve önerilen plana geç." />
      <div className="premium-card rounded-[2rem] p-6">
        <div className="grid gap-3 md:grid-cols-4">
          {[`Net: ${result.net}`, `Doğru: ${result.correct}`, `Yanlış: ${result.wrong}`, `Boş: ${result.blank}`].map((item) => <div key={item} className="rounded-3xl bg-gradient-to-br from-indigo-50 to-violet-50 p-5 font-black text-indigo-700 shadow-inner">{item}</div>)}
        </div>
        <div className="mt-6 grid gap-4 lg:grid-cols-[1fr_320px]">
          <div className="rounded-3xl bg-slate-50 p-5">
            <h2 className="text-2xl font-black">Önerilen çalışma planı</h2>
            <p className="mt-2 font-semibold text-slate-600">{sharpMessage}</p>
            <div className="mt-4 grid gap-3 md:grid-cols-3">
              {[
                ["1. gün", primaryWeak, "Kısa anlatım + 5 kolay soru"],
                ["2. gün", primaryWeak, "10 orta soru + yanlış açıklaması"],
                ["3. gün", secondaryWeak || primaryWeak, "20 soruluk mini final"],
              ].map(([day, topic, task]) => (
                <div key={`${day}-${topic}`} className="rounded-2xl bg-white p-4 shadow-inner">
                  <p className="text-sm font-black text-indigo-600">{day}</p>
                  <p className="font-black text-slate-900">{topic}</p>
                  <p className="mt-1 text-sm font-bold text-slate-500">{task}</p>
                </div>
              ))}
            </div>
          </div>
          <div className="rounded-3xl bg-gradient-to-br from-orange-100 to-amber-200 p-5 text-amber-900">
            <h3 className="text-xl font-black">En zayıf konu</h3>
            <p className="mt-2 text-2xl font-black">{result.weakTopic}</p>
          </div>
        </div>
        <div className="mt-5 grid gap-3 md:grid-cols-2">
          {Object.entries(result.topicScores).map(([topic, score]) => (
            <div key={topic} className="rounded-2xl bg-white/75 p-4 font-bold shadow-inner">
              <div className="flex justify-between"><span>{topic}</span><span>{score.correct}/{score.total}</span></div>
              <div className="mt-2 h-3 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-gradient-to-r from-indigo-600 to-violet-400" style={{ width: `${(score.correct / score.total) * 100}%` }} /></div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export function AdminPanelPage() {
  const game = useGame();
  const navigate = useNavigate();
  const [overview, setOverview] = useState(null);
  const [overviewLoading, setOverviewLoading] = useState(true);
  const adminOverviewState = useMemo(() => ({
    userId: game.state.userId,
    email: game.state.email,
    role: game.state.role,
  }), [game.state.userId, game.state.email, game.state.role]);
  useEffect(() => {
    let active = true;
    fetchAdminOverview(adminOverviewState)
      .then((data) => {
        if (active) setOverview(data);
      })
      .catch(() => {
        if (active) setOverview(null);
      })
      .finally(() => {
        if (active) setOverviewLoading(false);
      });
    return () => {
      active = false;
    };
  }, [adminOverviewState]);
  if (game.state.role !== "admin") {
    return (
      <section className="page-enter mx-auto max-w-3xl">
        <div className="premium-card rounded-[2rem] p-6 text-center">
          <h1 className="text-3xl font-black">Bu alan sadece admin hesapları içindir</h1>
          <p className="mt-2 font-semibold text-slate-500">Kullanıcı, içerik, sınav ve sistem yönetimi standart hesaplara kapalıdır.</p>
        </div>
      </section>
    );
  }

  const metrics = overview?.metrics || {};
  const realUsers = Array.isArray(overview?.users) ? overview.users : [];
  const overviewError = overview?.error || overview?.reason || "";
  const overviewStatusText = overviewLoading
    ? "Canlı kullanıcı kayıtları yükleniyor..."
    : overview?.ok
      ? `${realUsers.length} gerçek profil kaydı okundu${overview.source === "supabase_rpc" ? "; doğrudan Supabase bağlantısı kullanıldı" : ""}${overview.clerkImportSkipped ? "; Clerk aktarımı yapılandırılmadığı için atlandı" : ""}.`
      : overviewError === "admin_required"
        ? "Admin yetkisi doğrulanamadı. Sadece btylck hesabı bu listeyi görebilir."
        : overviewError === "missing_supabase_server_env"
          ? "Vercel'de SUPABASE_SERVICE_ROLE_KEY veya Supabase URL eksik."
          : overviewError
            ? `Canlı veri okunamadı: ${overviewError}`
            : "Canlı kullanıcı verisi henüz alınamadı.";
  const adminStats = [
    ["Toplam kullanıcı", metrics.totalUsers || 0],
    ["Profil tamamlayan", metrics.completedProfiles || 0],
    ["Gmail hesabı", metrics.googleUsers || 0],
    ["Admin", metrics.admins || 0],
    ["Çözülen soru", metrics.weeklySolved || 0],
  ];
  const healthRows = [
    ["Kimlik doğrulama", "Aktif", "Supabase / Clerk oturumları izleniyor", "good"],
    ["Profil kayıtları", realUsers.length ? "Aktif" : "Kontrol", realUsers.length ? "Canlı profiller Supabase'den okunuyor" : "Henüz canlı profil listesi boş", realUsers.length ? "good" : "warn"],
    ["Sınav motoru", "Aktif", "Haftalık LGS denemesi ve sıralama akışı hazır", "good"],
    ["Geri bildirim", "Açık", "Soru hatası ve destek bildirimleri iş kuyruğuna düşer", "good"],
  ];
  const auditRows = realUsers.slice(0, 4).map((user) => [
    `${user.displayName || user.username || user.email || "Kullanıcı"} giriş yaptı`,
    user.email || user.username || "E-posta yok",
    relativeTime(user.lastLoginAt || user.updatedAt || user.createdAt),
  ]);

  return (
    <section className="page-enter">
      <PageTitle
        title="Admin Paneli"
        subtitle="Kullanıcı rolleri, içerik denetimi, sınav operasyonu, destek ve sistem sağlığı için ana yönetim ekranı."
        action={<PrimaryButton onClick={() => navigate("/app/reports")}>Yeni duyuru</PrimaryButton>}
      />

      <div className="grid gap-4 md:grid-cols-5">
        {adminStats.map(([label, value]) => <MetricCard key={label} label={label} value={value} />)}
      </div>

      <div className="mt-5 grid gap-5 xl:grid-cols-[minmax(0,1fr)_360px]">
        <div className="space-y-5">
          <div className="premium-card rounded-[2rem] p-5">
            <div className="flex flex-col justify-between gap-3 md:flex-row md:items-center">
              <div>
                <h2 className="text-2xl font-black">Kullanıcı ve rol yönetimi</h2>
                <p className="font-semibold text-slate-500">Admin, editör, kurum ve öğretmen yetkileri tek merkezden izlenir.</p>
              </div>
              <button type="button" onClick={() => navigate("/app/institution")} className="button-pop rounded-2xl bg-indigo-900 px-4 py-3 text-sm font-black text-white">Rol ata</button>
            </div>
            <div className="mt-5 grid gap-3 lg:grid-cols-3">
              {platformRoles.map((role) => (
                <div key={role.id} className="rounded-3xl border border-white/70 bg-white/75 p-4 shadow-inner">
                  <div className="flex items-center gap-3">
                    <div className="grid h-11 w-11 place-items-center rounded-2xl bg-indigo-50 text-indigo-700"><Users size={20} /></div>
                    <div>
                      <p className="font-black text-slate-900">{role.name}</p>
                      <p className="text-xs font-bold text-slate-500">{role.id}</p>
                    </div>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {role.permissions.map((permission) => <span key={permission} className="status-pill text-indigo-700">{permission}</span>)}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="grid gap-5 lg:grid-cols-2">
            <AdminFeatureCard
              icon={ClipboardList}
              title="İçerik denetimi"
              subtitle="Taslak, kontrol bekleyen, yayındaki ve hatalı bildirilen içerikler."
              action="Kuyruğu aç"
              onAction={() => navigate("/app/editor")}
            >
              <div className="mt-4 space-y-3">
                {contentPipeline.slice(0, 4).map((item) => (
                  <div key={item.id} className="rounded-2xl bg-white/75 p-3 shadow-inner">
                    <div className="flex items-center justify-between gap-3">
                      <p className="min-w-0 truncate font-black text-slate-900">{item.title}</p>
                      <span className="shrink-0 rounded-full bg-indigo-50 px-3 py-1 text-xs font-black text-indigo-700">%{item.quality}</span>
                    </div>
                    <p className="mt-1 text-sm font-bold text-slate-500">{item.type} · {item.status}</p>
                  </div>
                ))}
              </div>
            </AdminFeatureCard>

            <AdminFeatureCard
              icon={FileCheck2}
              title="Sınav operasyonu"
              subtitle="Haftalık LGS denemeleri, soru kilidi, sıralama ve sonuç akışı."
              action="Sınav ayarla"
              onAction={() => navigate("/app/exams")}
            >
              <div className="mt-4 space-y-3">
                {trialHistory.map((trial) => (
                  <div key={trial.name} className="rounded-2xl bg-white/75 p-3 shadow-inner">
                    <div className="flex justify-between gap-3 font-black text-slate-900">
                      <span>{trial.name}</span>
                      <span>{trial.net} net</span>
                    </div>
                    <p className="mt-1 text-sm font-bold text-slate-500">Sınıf ort. {trial.classAverage} · Sıra {trial.countryRank}</p>
                  </div>
                ))}
              </div>
            </AdminFeatureCard>
          </div>

          <div className="premium-card rounded-[2rem] p-5">
            <h2 className="text-2xl font-black">Gerçek kullanıcı kayıtları</h2>
            <p className="mt-1 font-semibold text-slate-500">Bu tablo canlı Supabase profiles kayıtlarından gelir; bot veya örnek kullanıcı içermez.</p>
            <div className={`mt-4 rounded-3xl border p-4 text-sm font-black ${overview?.ok ? "border-emerald-200 bg-emerald-50 text-emerald-800" : overviewLoading ? "border-indigo-200 bg-indigo-50 text-indigo-800" : "border-amber-200 bg-amber-50 text-amber-900"}`}>
              {overviewStatusText}
            </div>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[860px] border-separate border-spacing-y-2 text-left">
                <thead className="text-sm font-black text-slate-500">
                  <tr><th>Kullanıcı</th><th>Gmail / E-posta</th><th>@ad</th><th>Rol</th><th>XP</th><th>Son giriş</th><th>Durum</th></tr>
                </thead>
                <tbody>
                  {realUsers.map((user) => (
                    <tr key={user.id || user.email || user.username} className="bg-white/75 font-bold shadow-inner">
                      <td className="rounded-l-2xl p-4 font-black">{user.displayName || user.username || "Kullanıcı"}</td>
                      <td className="p-4">{user.email || "E-posta yok"}</td>
                      <td className="p-4">@{user.username || "yok"}</td>
                      <td className="p-4">{user.role || "student"}</td>
                      <td className="p-4">{user.xp || 0}</td>
                      <td className="p-4">{relativeTime(user.lastLoginAt || user.updatedAt || user.createdAt)}</td>
                      <td className="rounded-r-2xl p-4"><span className={`status-pill ${user.profileCompleted ? "text-green-700" : "text-amber-700"}`}>{user.profileCompleted ? "Tamamlandı" : "Eksik"}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {!overviewLoading && !realUsers.length ? (
                <div className="rounded-3xl bg-white/75 p-5 text-center font-bold text-slate-500 shadow-inner">
                  {overviewStatusText}
                </div>
              ) : null}
            </div>
          </div>
        </div>

        <aside className="space-y-5">
          <div className="game-hero rounded-[2rem] p-5 text-white">
            <div className="relative z-10 flex items-center gap-3">
              <div className="grid h-12 w-12 place-items-center rounded-2xl bg-white/16"><ShieldCheck size={24} /></div>
              <div>
                <p className="text-sm font-black text-white/72">Admin oturumu</p>
                <h2 className="text-xl font-black">{studentDisplayName(game.state)}</h2>
              </div>
            </div>
            <div className="relative z-10 mt-5 grid gap-2">
              {[
                ["Profil", game.state.profileCompleted ? "Tamamlandı" : "Eksik"],
                ["Rol", game.state.role],
                ["E-posta", game.state.email || "Tanımsız"],
              ].map(([label, value]) => (
                <div key={label} className="rounded-2xl bg-white/12 p-3">
                  <p className="text-xs font-bold text-white/62">{label}</p>
                  <p className="mt-1 break-words font-black">{value}</p>
                </div>
              ))}
            </div>
          </div>

          <AdminFeatureCard icon={Activity} title="Sistem sağlığı" subtitle="Temel servislerin operasyon durumu." action="Logları aç" onAction={() => navigate("/app/reports")}>
            <div className="mt-4 space-y-3">
              {healthRows.map(([label, status, detail, tone]) => <AdminHealthRow key={label} label={label} status={status} detail={detail} tone={tone} />)}
            </div>
          </AdminFeatureCard>

          <AdminFeatureCard icon={AlertTriangle} title="Destek ve güvenlik" subtitle="Hata bildirimi, uygunsuz içerik ve hesap inceleme kuyruğu." action="Talepleri aç" onAction={() => navigate("/app/reports")}>
            <div className="mt-4 grid gap-3">
              {([
                ["Hesap güvenliği", "Oturum ve rol kontrolleri aktif"],
                ["Soru hatası", "Bildirim kuyruğu hazır"],
                ["Öğretmen onayı", "Başvuru kuyruğu hazır"],
              ]).map(([label, value]) => (
                <div key={label} className="rounded-2xl bg-white/75 p-3 shadow-inner">
                  <p className="font-black text-slate-900">{label}</p>
                  <p className="text-sm font-bold text-slate-500">{value}</p>
                </div>
              ))}
            </div>
          </AdminFeatureCard>

          <AdminFeatureCard icon={Settings} title="Hızlı işlemler" subtitle="En sık kullanılan yönetim aksiyonları." action="Ayarlar" onAction={() => navigate("/app/profile")}>
            <div className="mt-4 grid gap-2">
              {[
                ["Admin duyurusu yayınla", "/app/reports"],
                ["Yeni deneme taslağı aç", "/app/exams"],
                ["Editör daveti gönder", "/app/editor"],
                ["Bakım modu mesajı hazırla", "/app/reports"],
              ].map(([item, route]) => (
                <button key={item} type="button" onClick={() => navigate(route)} className="button-pop rounded-2xl border border-white/70 bg-white/75 px-4 py-3 text-left text-sm font-black text-slate-700 shadow-inner hover:bg-indigo-600 hover:text-white">
                  {item}
                </button>
              ))}
            </div>
          </AdminFeatureCard>

          <div className="premium-card rounded-[2rem] p-5">
            <h3 className="text-xl font-black">Son admin kayıtları</h3>
            <div className="mt-4 space-y-3">
              {(auditRows.length ? auditRows : [["Admin paneli açıldı", game.state.email || "admin", "Şimdi"]]).map(([event, actor, time]) => (
                <div key={`${event}-${time}`} className="rounded-2xl bg-white/75 p-3 shadow-inner">
                  <p className="font-black text-slate-900">{event}</p>
                  <p className="mt-1 text-sm font-bold text-slate-500">{actor} · {time}</p>
                </div>
              ))}
            </div>
          </div>
        </aside>
      </div>
    </section>
  );
}

export function TeacherPanelPage() {
  const game = useGame();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    schoolName: game.state.teacherVerification?.schoolName || "",
    branch: game.state.teacherVerification?.branch || "",
    documentType: game.state.teacherVerification?.documentType || "MEBBİS ekran görüntüsü",
    documentNote: game.state.teacherVerification?.documentNote || "",
  });
  const verification = game.state.teacherVerification || { status: "none" };

  if (game.state.role !== "teacher") {
    return (
      <section className="page-enter mx-auto max-w-3xl">
        <div className="premium-card rounded-[2rem] p-6 text-center">
          <h1 className="text-3xl font-black">Bu alan öğretmen hesapları içindir</h1>
          <p className="mt-2 font-semibold text-slate-500">Öğrenci hesaplarında öğretmen paneli görünmez ve kullanılamaz.</p>
        </div>
      </section>
    );
  }

  if (verification.status !== "approved") {
    function submitVerification(event) {
      event.preventDefault();
      game.saveProfile({
        teacherVerification: {
          ...form,
          status: "pending",
          submittedAt: Date.now(),
        },
      });
    }

    return (
      <section className="page-enter">
        <PageTitle title="Öğretmen doğrulama" subtitle="Okul paneli ve sınıf yönetimi için öğretmen hesabının onaylanması gerekir." />
        <div className="grid gap-5 lg:grid-cols-[1fr_360px]">
          <form onSubmit={submitVerification} className="premium-card rounded-[2rem] p-6">
            <div className="rounded-3xl bg-indigo-50 p-4 font-bold text-indigo-700">
              Derslig benzeri mantık: öğretmen üyelikleri onaylı/onaysız ayrılır. Onay için okul/branş bilgisi ve öğretmenliği gösteren belge gerekir.
            </div>
            <div className="mt-5 grid gap-3 md:grid-cols-2">
              <input value={form.schoolName} onChange={(event) => setForm({ ...form, schoolName: event.target.value })} className="rounded-2xl border-2 border-slate-100 p-4 font-bold outline-indigo-400" placeholder="Okul / kurum adı" />
              <input value={form.branch} onChange={(event) => setForm({ ...form, branch: event.target.value })} className="rounded-2xl border-2 border-slate-100 p-4 font-bold outline-indigo-400" placeholder="Branş" />
              <select value={form.documentType} onChange={(event) => setForm({ ...form, documentType: event.target.value })} className="rounded-2xl border-2 border-slate-100 p-4 font-bold outline-indigo-400 md:col-span-2">
                {["MEBBİS ekran görüntüsü", "Mezuniyet belgesi", "MEB personel kartı", "Kurum görev yazısı"].map((item) => <option key={item}>{item}</option>)}
              </select>
              <textarea value={form.documentNote} onChange={(event) => setForm({ ...form, documentNote: event.target.value })} className="min-h-28 rounded-2xl border-2 border-slate-100 p-4 font-bold outline-indigo-400 md:col-span-2" placeholder="Belge notu / açıklama" />
              <label className="rounded-2xl border-2 border-dashed border-slate-200 bg-slate-50 p-4 font-bold text-slate-500 md:col-span-2">
                Belge yükleme alanı hazırlandı. Gerçek depolama bağlanınca dosya güvenli arşive gönderilecek.
                <input type="file" className="mt-3 block w-full text-sm" disabled />
              </label>
            </div>
            <PrimaryButton type="submit" className="mt-5 w-full">Doğrulama başvurusu gönder</PrimaryButton>
            {verification.status === "pending" ? <p className="mt-3 rounded-2xl bg-amber-50 p-3 text-sm font-black text-amber-700">Başvurun kontrol bekliyor. Onay gelmeden sınıf/ödev/okul paneli açılmaz.</p> : null}
            <GhostButton onClick={() => game.saveProfile({ teacherVerification: { ...form, status: "approved", submittedAt: verification.submittedAt || Date.now(), approvedAt: Date.now() } })} className="mt-3 w-full">
              Ön izleme için onayla
            </GhostButton>
          </form>
          <div className="space-y-4">
            {[
              ["Onaylı öğretmen", "Sınıf oluşturma, öğrenci ekleme ve ödev atama araçlarına erişir."],
              ["Onaysız öğretmen", "İçerikleri inceleyebilir ama okul paneli ve öğrenci verilerine erişemez."],
              ["Gerekli belgeler", "MEBBİS ekran görüntüsü, mezuniyet belgesi, MEB personel kartı veya kurum görev yazısı."],
              ["Güven kuralı", "Öğrenci verisi sadece doğrulanmış öğretmen ve yetkili kurum hesaplarına açılır."],
            ].map(([title, detail]) => (
              <div key={title} className="premium-card rounded-3xl p-5">
                <h3 className="font-black">{title}</h3>
                <p className="mt-1 text-sm font-bold text-slate-500">{detail}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="page-enter">
      <PageTitle title="Öğretmen Paneli" subtitle="Sınıf oluşturma, ödev verme, test atama ve öğrenci ilerleme takibi için yönetim alanı." />
      <div className="grid gap-4 md:grid-cols-4">
        {[
          ["Aktif sınıf", mockClasses.length],
          ["Öğrenci", mockClasses.reduce((sum, item) => sum + item.students, 0)],
          ["Ödev tamamlama", `%${Math.round(mockClasses.reduce((sum, item) => sum + item.homeworkCompletion, 0) / mockClasses.length)}`],
          ["Sınıf başarı ort.", `%${Math.round(mockClasses.reduce((sum, item) => sum + item.averageAccuracy, 0) / mockClasses.length)}`],
        ].map(([label, value]) => <MetricCard key={label} label={label} value={value} />)}
      </div>
      <div className="mt-5 grid gap-5 lg:grid-cols-[1fr_380px]">
        <div className="space-y-4">
          {mockClasses.map((classroom) => (
            <div key={classroom.id} className="premium-card rounded-[2rem] p-5">
              <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                <div>
                  <h2 className="text-2xl font-black">{classroom.name}</h2>
                  <p className="font-bold text-slate-500">{classroom.teacher} · {classroom.students} öğrenci</p>
                </div>
                <PrimaryButton onClick={() => navigate("/app/tests")}>Test ata</PrimaryButton>
              </div>
              <div className="mt-4 grid gap-3 md:grid-cols-3">
                <MetricCard label="Başarı" value={`%${classroom.averageAccuracy}`} compact />
                <MetricCard label="Ödev" value={`%${classroom.homeworkCompletion}`} compact />
                <MetricCard label="Zayıf konular" value={classroom.weakTopics.length} compact />
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
                {classroom.weakTopics.map((topic) => <span key={topic} className="status-pill text-orange-700">{topic}</span>)}
              </div>
            </div>
          ))}
        </div>
        <div className="space-y-4">
          <div className="game-hero rounded-[2rem] p-5 text-white">
            <h3 className="relative z-10 text-xl font-black">Yeni ödev oluştur</h3>
            <p className="relative z-10 mt-2 font-bold text-white/80">Ders, konu, zorluk ve bitiş tarihini seçerek sınıfa net bir çalışma görevi gönder.</p>
            <PrimaryButton onClick={() => navigate("/app/tests")} className="relative z-10 mt-4 bg-white text-indigo-700 hover:bg-white">Ödev taslağı oluştur</PrimaryButton>
          </div>
          {mockAssignments.map((assignment) => (
            <div key={assignment.id} className="premium-card rounded-3xl p-4">
              <h3 className="font-black">{assignment.title}</h3>
              <p className="mt-1 text-sm font-bold text-slate-500">{assignment.className} · {assignment.questions} soru · {assignment.due}</p>
              <div className="mt-3 h-3 overflow-hidden rounded-full bg-slate-100">
                <div className="h-full rounded-full bg-gradient-to-r from-indigo-600 to-violet-400" style={{ width: `${assignment.completion}%` }} />
              </div>
              <p className="mt-2 text-sm font-black text-indigo-600">%{assignment.completion} tamamlandı</p>
            </div>
          ))}
        </div>
      </div>
      <StudentTable />
    </section>
  );
}

export function InstitutionPanelPage() {
  const game = useGame();
  if (!["institution", "admin"].includes(game.state.role)) {
    return (
      <section className="page-enter mx-auto max-w-3xl">
        <div className="premium-card rounded-[2rem] p-6 text-center">
          <h1 className="text-3xl font-black">Bu alan kurum hesapları içindir</h1>
          <p className="mt-2 font-semibold text-slate-500">Öğrenci ve standart öğretmen hesapları kurum paneline erişemez.</p>
        </div>
      </section>
    );
  }
  return (
    <section className="page-enter">
      <PageTitle title="Kurum Paneli" subtitle="Öğretmen, sınıf, öğrenci ve genel başarı raporları için temel kurum mimarisi." />
      <div className="grid gap-4 md:grid-cols-5">
        {[
          ["Öğretmen", institutionSummary.teachers],
          ["Sınıf", institutionSummary.classes],
          ["Öğrenci", institutionSummary.students],
          ["Ortalama net", institutionSummary.averageNet],
          ["Haftalık soru", institutionSummary.weeklySolved],
        ].map(([label, value]) => <MetricCard key={label} label={label} value={value} />)}
      </div>
      <div className="mt-5 grid gap-5 lg:grid-cols-[1fr_360px]">
        <div className="premium-card rounded-[2rem] p-5">
          <h2 className="text-2xl font-black">Genel başarı raporu</h2>
          <div className="mt-5 space-y-3">
            {mockClasses.map((classroom) => (
              <div key={classroom.id} className="rounded-3xl bg-white/75 p-4 shadow-inner">
                <div className="flex justify-between gap-3">
                  <div>
                    <h3 className="font-black">{classroom.name}</h3>
                    <p className="text-sm font-bold text-slate-500">{classroom.students} öğrenci · {classroom.teacher}</p>
                  </div>
                  <p className="font-black text-indigo-600">%{classroom.averageAccuracy}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
        <div className="space-y-4">
          {trustCards.map(([title, detail]) => (
            <div key={title} className="premium-card rounded-3xl p-5">
              <h3 className="font-black">{title}</h3>
              <p className="mt-1 text-sm font-bold text-slate-500">{detail}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export function EditorPanelPage() {
  const game = useGame();
  const navigate = useNavigate();
  if (!["admin", "editor"].includes(game.state.role)) {
    return (
      <section className="page-enter mx-auto max-w-3xl">
        <div className="premium-card rounded-[2rem] p-6 text-center">
          <h1 className="text-3xl font-black">Bu alan editör hesapları içindir</h1>
          <p className="mt-2 font-semibold text-slate-500">Soru onaylama ve içerik yayına alma işlemleri sadece yetkili editör/admin rolünde açılır.</p>
        </div>
      </section>
    );
  }
  const statusColors = {
    Taslak: "bg-slate-100 text-slate-600",
    "Kontrol bekliyor": "bg-amber-100 text-amber-700",
    "Onaylandı": "bg-green-100 text-green-700",
    "Yayında": "bg-indigo-100 text-indigo-700",
    "Hatalı bildirildi": "bg-rose-100 text-rose-700",
  };
  return (
    <section className="page-enter">
      <PageTitle title="Editör Paneli" subtitle="Soru ekleme, düzenleme, onaylama ve kalite kontrol süreci için mock içerik yönetimi." />
      <div className="grid gap-4 md:grid-cols-5">
        {contentStatuses.map((status) => (
          <MetricCard key={status} label={status} value={contentPipeline.filter((item) => item.status === status).length} />
        ))}
      </div>
      <div className="mt-5 grid gap-5 lg:grid-cols-[1fr_360px]">
        <div className="premium-card rounded-[2rem] p-5">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-2xl font-black">İçerik üretim kuyruğu</h2>
              <p className="font-semibold text-slate-500">Her içerik taslak, kontrol, onay ve yayın durumlarıyla takip edilir.</p>
            </div>
            <PrimaryButton onClick={() => navigate("/app/tests")}>Yeni soru ekle</PrimaryButton>
          </div>
          <div className="mt-5 space-y-3">
            {contentPipeline.map((item) => (
              <div key={item.id} className="rounded-3xl border border-white/70 bg-white/75 p-4 shadow-inner">
                <div className="flex flex-col justify-between gap-3 md:flex-row md:items-center">
                  <div>
                    <h3 className="font-black">{item.title}</h3>
                    <p className="text-sm font-bold text-slate-500">{item.type} · {item.editor}</p>
                  </div>
                  <span className={`rounded-full px-3 py-2 text-sm font-black ${statusColors[item.status]}`}>{item.status}</span>
                </div>
                <div className="mt-3 h-3 overflow-hidden rounded-full bg-slate-100">
                  <div className="h-full rounded-full bg-gradient-to-r from-orange-400 to-green-400" style={{ width: `${item.quality}%` }} />
                </div>
                <p className="mt-2 text-sm font-black text-slate-500">Kalite puanı %{item.quality}</p>
              </div>
            ))}
          </div>
        </div>
        <div className="space-y-4">
          <div className="game-hero rounded-[2rem] p-5 text-white">
            <h3 className="relative z-10 text-xl font-black">Kalite kontrol kuralları</h3>
            <ul className="relative z-10 mt-3 space-y-2 text-sm font-bold text-white/80">
              <li>Kazanım net mi?</li>
              <li>Doğru cevap tartışmasız mı?</li>
              <li>Çeldiriciler ölçme amacına uygun mu?</li>
              <li>Çözüm 8. sınıf dilinde mi?</li>
            </ul>
          </div>
          <div className="premium-card rounded-[2rem] p-5">
            <h3 className="text-xl font-black">Rol bazlı yetki</h3>
            <div className="mt-3 space-y-3">
              {platformRoles.map((role) => (
                <div key={role.id} className="rounded-2xl bg-white/70 p-3 shadow-inner">
                  <p className="font-black">{role.name}</p>
                  <p className="text-xs font-bold text-slate-500">{role.permissions.join(" · ")}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function AdminFeatureCard({ icon: Icon, title, subtitle, action, onAction, children }) {
  return (
    <div className="premium-card rounded-[2rem] p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 gap-3">
          <div className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-indigo-50 text-indigo-700">
            <Icon size={22} />
          </div>
          <div className="min-w-0">
            <h2 className="text-xl font-black text-slate-900">{title}</h2>
            <p className="mt-1 text-sm font-bold leading-6 text-slate-500">{subtitle}</p>
          </div>
        </div>
        <button type="button" onClick={onAction} className="button-pop shrink-0 rounded-2xl border border-white/70 bg-white/75 px-3 py-2 text-xs font-black text-indigo-700 shadow-sm hover:bg-indigo-600 hover:text-white">
          {action}
        </button>
      </div>
      {children}
    </div>
  );
}

function AdminHealthRow({ label, status, detail, tone }) {
  const good = tone === "good";
  return (
    <div className="rounded-2xl bg-white/75 p-3 shadow-inner">
      <div className="flex items-center justify-between gap-3">
        <p className="font-black text-slate-900">{label}</p>
        <span className={`rounded-full px-3 py-1 text-xs font-black ${good ? "bg-green-100 text-green-700" : "bg-amber-100 text-amber-700"}`}>{status}</span>
      </div>
      <p className="mt-1 text-sm font-bold text-slate-500">{detail}</p>
    </div>
  );
}

function MetricCard({ label, value, compact = false }) {
  return (
    <div className={`premium-card rounded-3xl ${compact ? "p-4" : "p-5"}`}>
      <p className="font-bold text-slate-500">{label}</p>
      <p className={`${compact ? "text-xl" : "text-2xl"} mt-2 font-black text-slate-900`}>{value}</p>
    </div>
  );
}

function StudentTable() {
  return (
    <div className="mt-5 premium-card rounded-[2rem] p-5">
      <h2 className="text-2xl font-black">Öğrenci bazlı analiz</h2>
      <div className="mt-4 overflow-x-auto">
        <table className="w-full min-w-[720px] border-separate border-spacing-y-2 text-left">
          <thead className="text-sm font-black text-slate-500">
            <tr><th>Öğrenci</th><th>Sınıf</th><th>XP</th><th>Doğru oranı</th><th>Çözülen</th><th>Zayıf konu</th><th>Ödev</th></tr>
          </thead>
          <tbody>
            {mockStudents.map((student) => (
              <tr key={student.id} className="rounded-3xl bg-white/75 font-bold shadow-inner">
                <td className="rounded-l-2xl p-4 font-black">{student.name}</td>
                <td className="p-4">{student.grade}</td>
                <td className="p-4">{student.xp}</td>
                <td className="p-4">%{student.accuracy}</td>
                <td className="p-4">{student.solved}</td>
                <td className="p-4 text-orange-600">{student.weakTopic}</td>
                <td className="rounded-r-2xl p-4">%{student.homework}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
