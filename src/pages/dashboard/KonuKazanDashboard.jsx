import { BarChart3, BookOpen, Check, Flame, Gift, Target, Zap } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useNavigate, useOutletContext } from "react-router-dom";
import { brandConfig } from "../../config/brand";
import { topics } from "../../data/topics";
import { PrimaryButton } from "../../components/ui/Buttons";
import { ProgressRing, XPBar } from "../../components/ui/Counters";
import { Modal } from "../../components/ui/Modal";
import { fetchLeagueProfiles } from "../../lib/supabaseDb";
import { topicProgress } from "../../utils/progress";
import { studentDisplayName } from "../../utils/displayName";
import {
  buildDailyLearningRoute,
  getAdaptiveFocus as engineAdaptiveFocus,
} from "../../engine/learningEngine";

function useGame() {
  return useOutletContext();
}

function getAdaptiveFocus(game) {
  return engineAdaptiveFocus(game.state);
}

function dailyQuestsFor(game) {
  const focus = getAdaptiveFocus(game);
  const route = buildDailyLearningRoute(game.state);
  const sameSubjectTopics = topics.filter((topic) => topic.subjectId === focus.topic.subjectId && topic.id !== focus.topic.id);
  const practiceTopic = sameSubjectTopics.find((topic) => topicProgress(game.state, topic.id) < 80) || focus.topic;
  const reviewTopic = sameSubjectTopics.find((topic) => topic.id !== practiceTopic.id && topicProgress(game.state, topic.id) < 80) || focus.topic;
  return [
    { id: "adaptive-focus", title: `${route.focusTopic.name} güçlendirme`, topicId: route.focusTopic.id, icon: BookOpen, xp: 25, coins: 8, minutes: route.estimatedTime, difficulty: focus.difficulty, progress: focus.mastery, total: 1, done: focus.mastery >= 100 ? 1 : 0 },
    { id: "focus-practice", title: `${route.focusLesson}: ${practiceTopic.name}`, topicId: practiceTopic.id, icon: Target, xp: 30, coins: 10, minutes: 7, difficulty: focus.difficulty, progress: topicProgress(game.state, practiceTopic.id) },
    { id: "focus-review", title: `Tekrar: ${reviewTopic.name}`, topicId: reviewTopic.id, icon: Zap, xp: 15, coins: 6, minutes: 3, difficulty: "Kolay", progress: topicProgress(game.state, reviewTopic.id) },
    { id: "bonus-yanlis-duzelt", title: "Bonus: Yanlışlarını düzelt", topicId: focus.topic.id, icon: BarChart3, xp: 40, coins: 15, minutes: 6, difficulty: "Bonus", progress: game.state.wrongs.length ? 10 : 100, total: 3, done: Math.min(3, game.state.wrongs.length ? 1 : 3) },
  ];
}

function buildDailyCoachPlan(focus) {
  return [
    { title: "Kısa anlatım", detail: `${focus.topic.name} konusunu 3 dakikada toparla.`, action: `/app/lesson/${focus.topic.id}/mini-anlatim`, icon: BookOpen },
    { title: "Benzer soru", detail: `${focus.difficulty} seviyede 5 soru çöz.`, action: `/app/quiz/${focus.topic.id}?difficulty=${focus.difficulty}&count=5`, icon: Target },
    { title: "Yanlış avı", detail: "Yanlışlarını Derslit açıklamasıyla kapat.", action: "/app/wrongs", icon: BarChart3 },
  ];
}

export function KonuKazanDashboard() {
  const game = useGame();
  const navigate = useNavigate();
  const [notice, setNotice] = useState(null);
  const focus = getAdaptiveFocus(game);
  const quests = dailyQuestsFor(game);
  const completedQuestCount = (game.state.completedDailyQuests || []).filter((id) => !id.includes("bonus")).length;
  const [leagueRank, setLeagueRank] = useState("-");
  const leagueState = useMemo(() => ({
    userId: game.state.userId,
    email: game.state.email,
    username: game.state.username,
    profileLink: game.state.profileLink,
    xp: game.state.xp,
  }), [game.state.userId, game.state.email, game.state.username, game.state.profileLink, game.state.xp]);

  useEffect(() => {
    let active = true;
    fetchLeagueProfiles(leagueState, 100)
      .then((players) => {
        if (!active) return;
        const currentId = leagueState.userId;
        const currentEmail = leagueState.email;
        const currentUsername = String(leagueState.username || leagueState.profileLink || "").replace("@", "");
        const currentPlayer = {
          id: currentId || "current-user",
          email: currentEmail,
          username: currentUsername,
          xp: leagueState.xp || 0,
        };
        const hasCurrent = players.some((player) => player.id === currentPlayer.id || player.email === currentPlayer.email || player.username === currentPlayer.username);
        const board = [...players, ...(hasCurrent ? [] : [currentPlayer])].sort((a, b) => (b.xp || 0) - (a.xp || 0));
        const rank = board.findIndex((player) => player.id === currentPlayer.id || player.email === currentPlayer.email || player.username === currentPlayer.username) + 1;
        setLeagueRank(rank || "-");
      })
      .catch(() => {
        if (active) setLeagueRank("-");
      });
    return () => {
      active = false;
    };
  }, [leagueState]);

  function claimChest() {
    setNotice(game.claimDailyChest().reason);
  }

  return (
    <section className="page-enter kk-dashboard min-h-[calc(100vh-7rem)] pb-8">
      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_21rem] 2xl:grid-cols-[minmax(0,1fr)_22rem]">
        <main className="min-w-0 space-y-6">
          <HeroCard game={game} focus={focus} onChest={claimChest} />
          <SmartPlanCard focus={focus} onNavigate={navigate} />
          <TaskSection game={game} quests={quests} onNavigate={navigate} />
          <div className="grid gap-6 lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)]">
            <DailyRouteCard onStart={() => navigate("/app/tests")} />
            <ContinueCard focus={focus} onContinue={() => navigate(`/app/lesson/${focus.topic.id}/mini-anlatim`)} />
          </div>
        </main>
        <RightStatsPanel game={game} focus={focus} completedQuestCount={completedQuestCount} leagueRank={leagueRank} onChest={claimChest} onNavigate={navigate} />
      </div>
      {notice ? <Modal title="KonuKazan ödülü" confirmText="Tamam" onConfirm={() => setNotice(null)} onCancel={() => setNotice(null)}>{notice}</Modal> : null}
    </section>
  );
}

function HeroCard({ game, focus, onChest }) {
  const displayName = dashboardDisplayName(game.state);
  const grade = game.state.grade || "8. sınıf";
  const goal = String(game.state.goal || "LGS").replace("hazırlanmak", "hazırlığı");

  return (
    <section className="kk-hero-card kk-home-hero hero-shine overflow-hidden rounded-[2.25rem] p-5 text-white shadow-2xl shadow-blue-500/20 md:p-7">
      <div className="absolute -right-20 -top-24 h-64 w-64 rounded-full bg-white/18 blur-3xl" />
      <div className="absolute -bottom-24 left-1/3 h-56 w-56 rounded-full bg-cyan-300/20 blur-3xl" />
      <div className="relative z-10 grid gap-6 lg:grid-cols-[minmax(0,1fr)_17rem] lg:items-stretch">
        <div className="flex min-h-[19rem] flex-col justify-between gap-5 lg:min-h-[18.5rem]">
          <div>
            <div className="inline-flex rounded-full border border-white/20 bg-white/14 px-3 py-2 text-sm font-black text-blue-50 backdrop-blur">
              {grade} · {goal} · Seviye {game.levelInfo.level}
            </div>
            <h1 className="mt-4 max-w-2xl text-4xl font-black leading-tight md:text-5xl">Merhaba {displayName} 👋</h1>
            <p className="mt-3 max-w-2xl text-base font-bold leading-7 text-white/82">Bugünkü rotan hazır. Sana özel hedef: <span className="font-black text-white">{focus.topic.name}</span>. Kısa görevler yanlışlarına ve konu ustalığına göre seçildi.</p>
          </div>
          <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_auto] md:items-end">
            <div className="glass-panel rounded-3xl p-4">
              <XPBar xp={game.state.xp} levelInfo={game.levelInfo} light />
            </div>
            <div className="flex flex-wrap gap-2 md:justify-end">
              <HeroPill icon={Flame} label={`${game.state.streak || 0} günlük seri`} />
              <button onClick={onChest} className="button-pop rounded-2xl border border-white/18 bg-white/16 px-3 py-2 text-sm font-black backdrop-blur">
                <Gift className="mr-2 inline" size={17} /> {game.state.chestOpened ? "Sandık açıldı" : "Günün sandığı"}
              </button>
            </div>
          </div>
        </div>
        <MascotCoachCard message={game.state.mascotMessage} />
      </div>
    </section>
  );
}

function dashboardDisplayName(state) {
  return studentDisplayName(state);
}

function HeroPill({ icon: Icon, label }) {
  return (
    <div className="rounded-2xl border border-white/18 bg-white/16 px-3 py-2 text-sm font-black backdrop-blur">
      <Icon className="mr-2 inline" size={17} /> {label}
    </div>
  );
}

function MascotCoachCard({ message }) {
  const shortMessage = String(message || "Bugünkü rotanı takip et.").replace(/\s+/g, " ").slice(0, 92);
  return (
    <div className="glass-panel flex flex-col justify-between rounded-[1.8rem] p-4 text-center">
      <div>
        <div className="kk-brand-icon-frame pulse-glow mx-auto h-28 w-28 overflow-hidden rounded-[1.8rem] shadow-xl md:h-32 md:w-32">
          <img src={brandConfig.profileImage} alt={`${brandConfig.appName} koçu`} className="h-full w-full object-cover" />
        </div>
        <p className="mt-4 text-lg font-black">KonuKazan koçu</p>
        <p className="mt-2 text-sm font-bold leading-6 text-white/78">{shortMessage}</p>
      </div>
      <div className="mt-4 rounded-2xl bg-white/12 px-3 py-2 text-xs font-black text-cyan-100">Öğren, ilerle, kazan</div>
    </div>
  );
}

function SmartPlanCard({ focus, onNavigate }) {
  const coachPlan = buildDailyCoachPlan(focus);
  return (
    <section className="kk-smart-plan hero-shine overflow-hidden rounded-[2.1rem] bg-gradient-to-br from-slate-950 via-blue-900 to-violet-700 p-5 text-white shadow-2xl shadow-blue-950/18 md:p-6">
      <div className="relative z-10 grid gap-5 lg:grid-cols-[minmax(0,1fr)_12rem] lg:items-center">
        <div>
          <p className="font-black text-cyan-200">KonuKazan Akıllı Plan</p>
          <h2 className="mt-1 text-2xl font-black md:text-3xl">Bugünkü hedefin hazır: {focus.topic.name}</h2>
          <p className="mt-2 max-w-2xl font-semibold leading-7 text-white/75">Tek ana odak bu konu. Kısa anlatım, benzer soru ve yanlış avı aynı hedefe bağlandı.</p>
        </div>
        <MasteryTile value={focus.mastery} />
      </div>
      <div className="relative z-10 mt-5 grid gap-3 md:grid-cols-3">
        {coachPlan.map((item) => <SmartAction key={item.title} item={item} onNavigate={onNavigate} />)}
      </div>
    </section>
  );
}

function MasteryTile({ value }) {
  return (
    <div className="rounded-3xl border border-white/10 bg-white/14 p-4 text-center shadow-inner backdrop-blur lg:max-w-48">
      <p className="text-sm font-black text-cyan-100">Konu ustalığı</p>
      <p className="mt-1 text-3xl font-black leading-none">%{value}</p>
      <div className="mt-4 h-2.5 overflow-hidden rounded-full bg-white/20">
        <div className="h-full rounded-full bg-gradient-to-r from-cyan-300 to-green-300" style={{ width: `${value}%` }} />
      </div>
    </div>
  );
}

function SmartAction({ item, onNavigate }) {
  const Icon = item.icon;
  return (
    <button onClick={() => onNavigate(item.action)} className="button-pop flex min-h-32 flex-col rounded-3xl border border-white/10 bg-white/12 p-4 text-left backdrop-blur hover:bg-white/20">
      <Icon size={22} />
      <h3 className="mt-3 text-base font-black">{item.title}</h3>
      <p className="mt-1 text-sm font-bold leading-5 text-white/70">{item.detail}</p>
    </button>
  );
}

function TaskSection({ game, quests, onNavigate }) {
  return (
    <section className="premium-card rounded-[2.1rem] p-5 md:p-6">
      <SectionHeader
        eyebrow="Bugünkü hedefin hazır"
        title="Günlük görevler"
        detail="Kısa, ölçülebilir ve ödüllü çalışma adımları."
        action={<span className="rounded-full bg-emerald-50 px-3 py-2 text-sm font-black text-emerald-700 ring-1 ring-emerald-200/80">{game.state.dailyCompleted}/{game.state.dailyGoal} hedef</span>}
      />
      <div className="mt-5 grid gap-4 md:grid-cols-2 2xl:grid-cols-4">
        {quests.map((quest) => (
          <TaskCard
            key={quest.id}
            quest={quest}
            completed={(game.state.completedDailyQuests || []).includes(quest.id)}
            onStart={() => onNavigate(`/app/quiz/${quest.topicId}?dailyQuest=${quest.id}&count=5`)}
          />
        ))}
      </div>
    </section>
  );
}

function SectionHeader({ eyebrow, title, detail, action }) {
  return (
    <div className="flex flex-col justify-between gap-3 md:flex-row md:items-end">
      <div>
        <p className="text-sm font-black text-cyan-600">{eyebrow}</p>
        <h2 className="text-2xl font-black text-slate-950 md:text-3xl">{title}</h2>
        <p className="mt-1 font-semibold text-slate-500">{detail}</p>
      </div>
      {action}
    </div>
  );
}

function TaskCard({ quest, completed, onStart }) {
  const Icon = quest.icon;
  const status = completed ? "Ödül alındı" : quest.progress > 35 ? "Devam et" : "Başla";
  return (
    <article className="button-pop quest-card kk-home-task-card flex min-h-[15.5rem] flex-col rounded-[1.75rem] p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="grid h-12 w-12 place-items-center rounded-2xl bg-gradient-to-br from-blue-600 to-cyan-400 text-white shadow-lg shadow-blue-400/25"><Icon size={20} /></div>
        <span className={`status-pill text-sm ${completed ? "bg-green-100 text-green-700" : "bg-cyan-50 text-cyan-700"}`}>{completed ? "Tamamlandı" : `+${quest.xp} XP`}</span>
      </div>
      <h3 className="kk-task-title mt-4 text-lg font-black leading-6 text-slate-950">{quest.title}</h3>
      <p className="mt-1 text-sm font-bold text-slate-500">{quest.minutes} dk · {quest.difficulty} · +{quest.coins} coin</p>
      <div className="mt-auto pt-6">
        <div className="mb-2 flex items-center justify-between text-xs font-black text-slate-500">
          <span>{quest.done ?? Math.round((quest.progress || 0) / 100)}/{quest.total ?? 1} tamamlandı</span>
          <span>%{Math.max(0, Math.min(100, Math.round(quest.progress || 0)))}</span>
        </div>
        <div className="h-3 overflow-hidden rounded-full bg-slate-100 shadow-inner">
          <div className="h-full rounded-full bg-gradient-to-r from-green-400 to-cyan-400 transition-all duration-700" style={{ width: `${quest.progress}%` }} />
        </div>
      </div>
      <PrimaryButton onClick={onStart} disabled={completed} className={`mt-5 w-full min-h-11 ${completed ? "opacity-70" : ""}`}>{status}</PrimaryButton>
    </article>
  );
}

function DailyRouteCard({ onStart }) {
  const routeSteps = [
    { label: "3 dk", title: "Konu kartı", icon: BookOpen, color: "from-blue-500 to-cyan-400" },
    { label: "5 soru", title: "Mini test", icon: Target, color: "from-violet-500 to-blue-500" },
    { label: "2 dk", title: "Yanlış avı", icon: BarChart3, color: "from-rose-500 to-orange-400" },
    { label: "Ödül", title: "Sandık aç", icon: Gift, color: "from-amber-300 to-orange-500" },
  ];
  return (
    <section className="premium-card rounded-[2.1rem] p-5 md:p-6">
      <SectionHeader eyebrow="10 dakikalık rota" title="Her gün küçük bir galibiyet" detail="Konu çalış, mini test çöz, yanlışını kapat ve sandığı aç." />
      <div className="mt-5 grid gap-3 sm:grid-cols-2">
        {routeSteps.map((step) => {
          const Icon = step.icon;
          return (
            <div key={step.title} className="button-pop rounded-3xl border border-white/70 bg-white/75 p-4 shadow-sm backdrop-blur">
              <div className={`grid h-11 w-11 place-items-center rounded-2xl bg-gradient-to-br ${step.color} text-white shadow-lg`}><Icon size={18} /></div>
              <p className="mt-3 text-sm font-black text-slate-400">{step.label}</p>
              <p className="font-black text-slate-900">{step.title}</p>
            </div>
          );
        })}
      </div>
      <PrimaryButton onClick={onStart} className="mt-5 w-full">Rotaya başla</PrimaryButton>
    </section>
  );
}

function ContinueCard({ focus, onContinue }) {
  return (
    <section className="premium-card rounded-[2.1rem] p-5 md:p-6">
      <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
        <div>
          <p className="font-black text-blue-600">Devam et</p>
          <h2 className="text-3xl font-black text-slate-950">{focus.topic.name}</h2>
          <div className="mt-3 grid gap-2 text-sm font-bold text-slate-600">
            <p><span className="font-black text-slate-900">Son kaldığın yer:</span> {focus.topic.name} kısa tekrar</p>
            <p><span className="font-black text-slate-900">Sıradaki görev:</span> 5 soruluk mini test</p>
            <p><span className="font-black text-slate-900">Ustalık:</span> %{focus.mastery}</p>
          </div>
        </div>
        <ProgressRing value={focus.mastery} label="ustalık" />
      </div>
      <PrimaryButton onClick={onContinue} className="mt-5 w-full sm:w-auto">Derse Devam Et</PrimaryButton>
    </section>
  );
}

function WeeklyStreakCard({ game, compact = false }) {
  const days = weekDaysFromMonday();
  const activeDates = new Set(game.state.activeDates || []);
  return (
    <section className={`level-map-panel rounded-[2.1rem] ${compact ? "p-4" : "p-5 md:p-6"}`}>
      {compact ? (
        <div>
          <p className="text-sm font-black text-cyan-600">Haftalık seri</p>
          <h2 className="text-xl font-black text-slate-950">{game.state.streak || 0} günlük seri</h2>
        </div>
      ) : (
        <SectionHeader eyebrow="Gerçek günlük takip" title="Haftalık seri" detail="Çalışılan günler hesabındaki günlük giriş kayıtlarından beslenir." />
      )}
      <div className={`mt-4 grid grid-cols-7 ${compact ? "gap-1.5" : "gap-2"}`}>
        {days.map((day) => {
          const active = activeDates.has(day.key);
          return (
            <div key={day.key} className={`grid place-items-center rounded-2xl px-1 text-center font-black ${compact ? "min-h-14 text-[0.7rem]" : "min-h-20"} ${active ? "bg-green-100 text-green-700" : day.today ? "bg-blue-600 text-white shadow-lg shadow-blue-500/20 pulse-glow" : "bg-slate-100 text-slate-400"}`}>
              <span>{day.label}</span>
              {active ? <Check size={compact ? 14 : 18} /> : day.today ? <span className="text-[0.65rem]">Bugün</span> : <Flame size={compact ? 13 : 16} />}
            </div>
          );
        })}
      </div>
    </section>
  );
}

function RecentWinsSection({ game, focus, compact = false }) {
  const wins = [
    { title: "Konu odağı net", detail: `${focus.topic.name} bugün ilk sırada.`, icon: Target, color: "from-blue-600 to-cyan-400" },
    { title: "Soru temposu", detail: `${game.state.solvedQuestions || 0} soru çözüldü, doğruluk oranı %${game.accuracy}.`, icon: BarChart3, color: "from-emerald-500 to-cyan-500" },
    { title: "Seri korunuyor", detail: `${game.state.streak || 0} günlük seri aktif.`, icon: Flame, color: "from-orange-400 to-rose-500" },
  ];
  return (
    <section className={`premium-card rounded-[2.1rem] ${compact ? "p-4" : "p-5 md:p-6"}`}>
      {compact ? (
        <div>
          <p className="text-sm font-black text-cyan-600">Bu hafta</p>
          <h2 className="text-xl font-black text-slate-950">Son başarılar</h2>
        </div>
      ) : (
        <SectionHeader eyebrow="Bu hafta" title="Son başarılar" detail="İlerleme, öneri ve kazanımlar burada toparlanır." />
      )}
      <div className={`mt-4 grid gap-3 ${compact ? "" : "md:grid-cols-3"}`}>
        {wins.map((win) => {
          const Icon = win.icon;
          return (
            <div key={win.title} className={`button-pop rounded-3xl border border-white/70 bg-white/70 shadow-sm backdrop-blur ${compact ? "flex items-start gap-3 p-3" : "p-4"}`}>
              <div className={`grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-gradient-to-br ${win.color} text-white shadow-lg`}><Icon size={18} /></div>
              <div>
                <h3 className={`${compact ? "text-sm" : ""} font-black text-slate-950`}>{win.title}</h3>
                <p className="mt-1 text-sm font-bold leading-5 text-slate-500">{win.detail}</p>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

function RightStatsPanel({ game, focus, completedQuestCount, leagueRank, onChest, onNavigate }) {
  return (
    <aside className="space-y-4 xl:sticky xl:top-5">
      <TodayStatusCard game={game} completedQuestCount={completedQuestCount} leagueRank={leagueRank} />
      <WeeklyStreakCard game={game} compact />
      <RecentWinsSection game={game} focus={focus} compact />
      <CoachSuggestionCard focus={focus} onNavigate={onNavigate} />
      <ChestCard opened={game.state.chestOpened} onChest={onChest} />
    </aside>
  );
}

function TodayStatusCard({ game, completedQuestCount, leagueRank }) {
  const goal = Math.max(1, game.state.dailyGoal || 7);
  const percent = Math.min(100, Math.round((completedQuestCount / goal) * 100));
  return (
    <section className="kk-today-card rounded-3xl p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-black text-emerald-700">Bugünkü durum</p>
          <h3 className="mt-1 text-2xl font-black text-emerald-950">{completedQuestCount}/{goal} tamamlandı</h3>
        </div>
        <div className="grid h-12 w-12 place-items-center rounded-2xl bg-emerald-100 text-emerald-700">
          <Target size={24} />
        </div>
      </div>
      <div className="mt-4 h-2.5 overflow-hidden rounded-full bg-emerald-100">
        <div className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-cyan-400 transition-all duration-700" style={{ width: `${percent}%` }} />
      </div>
      <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
        <div className="rounded-2xl bg-white/70 p-3">
          <p className="font-bold text-emerald-700">Toplam XP</p>
          <p className="text-xl font-black text-slate-950">{game.state.xp}</p>
        </div>
        <div className="rounded-2xl bg-white/70 p-3">
          <p className="font-bold text-emerald-700">Lig sırası</p>
          <p className="text-xl font-black text-slate-950">#{leagueRank}</p>
        </div>
      </div>
    </section>
  );
}

function CoachSuggestionCard({ focus, onNavigate }) {
  return (
    <div className="premium-card rounded-3xl p-5">
      <p className="font-bold text-slate-500">Derslit önerisi</p>
      <h3 className="mt-2 text-xl font-black text-slate-950">{focus.topic.name}</h3>
      <p className="mt-1 text-sm font-bold leading-5 text-slate-500">Ustalık %{focus.mastery}. Önce kısa anlatım, sonra {focus.difficulty} mini test.</p>
      <PrimaryButton onClick={() => onNavigate(`/app/lesson/${focus.topic.id}/mini-anlatim`)} className="mt-4 w-full">Konuya git</PrimaryButton>
    </div>
  );
}

function ChestCard({ opened, onChest }) {
  return (
    <button onClick={onChest} className="button-pop kk-chest-card wiggle-hover overflow-hidden rounded-3xl bg-gradient-to-br from-amber-300 to-orange-500 p-4 text-left text-white shadow-xl shadow-orange-400/25">
      <Gift size={28} />
      <h3 className="mt-3 text-xl font-black">{opened ? "Sandık açıldı" : "Günlük sandık"}</h3>
      <p className="mt-1 text-sm font-bold text-white/80">3 görev bitir, +80 XP ve 45 coin al.</p>
    </button>
  );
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
