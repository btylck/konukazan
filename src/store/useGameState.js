import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { isBtylckAdminIdentity, normalizeRoleForBtylck } from "../config/adminAccess";
import { brandConfig } from "../config/brand";
import { isDemoAdminProfile } from "../config/demoAdmin";
import { defaultUser, levelFromXp } from "../data/user";
import { getAccessToken, getStoredSession } from "../lib/supabaseAuth";
import { deleteUserNote, fetchDailyActivity, fetchProfile, fetchProgressSnapshot, fetchSubjectProgress, fetchUserExamResults, fetchUserNotes, fetchUserStats, fetchUserTestResults, fetchUserWrongAnswers, fetchWeakTopics, handleDailyActivity, markWrongAnswerFixed, recordExamAttempt, recordQuizAttempt, recordWrongAnswer, saveProgressSnapshot, submitTeacherVerification, suggestProfileUsername, updateProfileFields, upsertProfile, upsertUserNote } from "../lib/supabaseDb";
import { nextMonthlyPlusExpiry, normalizePlanState, PLUS_BADGES, PLUS_COIN_COST, recordDailyTestUse } from "../lib/plans";

const STORAGE_KEY = "konukazan-state-v2";
const DEMO_SESSION_KEY = "konukazan-demo-session";
const DEMO_COIN_GRANT_VERSION = 2;
const DEMO_STARTING_COINS = 100;

function stateStorageKey(userId) {
  return userId ? `${STORAGE_KEY}:${userId}` : STORAGE_KEY;
}

function currentSessionUserId() {
  const session = getStoredSession();
  if (session?.clerk && session?.user?.id) return session.user.id;
  return session?.profileId || session?.profile_id || session?.user?.profileId || session?.user?.profile_id || session?.user?.id || session?.session?.user?.id || "";
}

function currentStorageUserId(fallbackId = "") {
  return currentSessionUserId() || fallbackId;
}

function sameProfileIdentity(current = {}, remote = {}) {
  const currentEmail = String(current.email || "").trim().toLowerCase();
  const remoteEmail = String(remote.email || "").trim().toLowerCase();
  const currentUsername = String(current.username || current.profileLink || "").replace("@", "").trim().toLowerCase();
  const remoteUsername = String(remote.username || remote.profile_link || "").replace("@", "").trim().toLowerCase();
  return Boolean(
    !current.userId ||
    current.userId === remote.id ||
    current.userId === remote.clerk_user_id ||
    (currentEmail && remoteEmail && currentEmail === remoteEmail) ||
    (currentUsername && remoteUsername && currentUsername === remoteUsername),
  );
}

function clamp(value, min = 0, max = 100) {
  return Math.max(min, Math.min(max, value));
}

function localDateString(date = new Date()) {
  const offsetDate = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return offsetDate.toISOString().slice(0, 10);
}

function daysBetween(fromDate, toDate) {
  const from = new Date(`${fromDate}T00:00:00`);
  const to = new Date(`${toDate}T00:00:00`);
  return Math.round((to - from) / 86400000);
}

function mondayIndex(date = new Date()) {
  return (date.getDay() + 6) % 7;
}

function streakFromDates(activeDates = [], today = localDateString()) {
  const dates = new Set(activeDates.filter(Boolean));
  dates.add(today);
  let streak = 0;
  const cursor = new Date(`${today}T00:00:00`);
  while (dates.has(localDateString(cursor))) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

function weeklyActivityFromDates(activeDates = [], fallback = []) {
  const next = Array.isArray(fallback) && fallback.length === 7 ? [...fallback] : [0, 0, 0, 0, 0, 0, 0];
  activeDates.forEach((dateString) => {
    if (!dateString) return;
    const date = new Date(`${dateString}T00:00:00`);
    const diff = daysBetween(dateString, localDateString());
    if (diff >= 0 && diff < 7) next[mondayIndex(date)] = Math.max(next[mondayIndex(date)] || 0, 1);
  });
  return next;
}

function weeklyQuestionsFromDailyActivity(rows = [], fallback = []) {
  const next = Array.isArray(fallback) && fallback.length === 7 ? [...fallback] : [0, 0, 0, 0, 0, 0, 0];
  rows.forEach((row) => {
    const dateString = row?.activity_date;
    if (!dateString) return;
    const diff = daysBetween(dateString, localDateString());
    if (diff < 0 || diff >= 7) return;
    const date = new Date(`${dateString}T00:00:00`);
    next[mondayIndex(date)] = Math.max(next[mondayIndex(date)] || 0, Number(row.solved_questions || 0));
  });
  return next;
}

function applyLocalDailyActivity(state) {
  const today = localDateString();
  const activeDates = Array.from(new Set([...(state.activeDates || []), today])).sort();
  const alreadyActiveToday = state.lastActiveDate === today;
  const streak = alreadyActiveToday
    ? Math.max(state.streak || 0, streakFromDates(activeDates, today))
    : streakFromDates(activeDates, today);
  const weeklyActivity = weeklyActivityFromDates(activeDates, state.weeklyActivity);
  const isNewDay = state.lastActiveDate && state.lastActiveDate !== today;
  return {
    ...state,
    streak,
    longestStreak: Math.max(state.longestStreak || 0, streak),
    lastActiveDate: today,
    activeDates,
    weeklyActivity,
    ...(isNewDay ? { dailyCompleted: 0, completedDailyQuests: [], chestOpened: false } : {}),
  };
}

function bumpTodayActivity(weeklyActivity = [], amount = 1) {
  const next = Array.isArray(weeklyActivity) && weeklyActivity.length === 7 ? [...weeklyActivity] : [0, 0, 0, 0, 0, 0, 0];
  const index = mondayIndex();
  next[index] = Math.max(1, (Number(next[index]) || 0) + amount);
  return next;
}

function mergeUniqueArrays(localValue = [], remoteValue = []) {
  return Array.from(new Set([...(Array.isArray(localValue) ? localValue : []), ...(Array.isArray(remoteValue) ? remoteValue : [])]));
}

function noteFromRemote(note) {
  return {
    id: note.id,
    userId: note.user_id,
    title: note.title,
    lesson: note.lesson,
    topic: note.topic,
    type: note.type,
    content: note.content,
    tags: Array.isArray(note.tags) ? note.tags : [],
    isFavorite: Boolean(note.is_favorite),
    createdAt: note.created_at,
    updatedAt: note.updated_at,
  };
}

function updateTopicMastery(currentMastery = {}, topicResults = []) {
  const next = { ...currentMastery };
  topicResults.forEach((result) => {
    const masteryKey = `${result.grade || "8. sınıf"}:${result.topicId}`;
    const previous = next[masteryKey] || {
      topicId: result.topicId,
      topic: result.topic,
      lesson: result.lesson,
      grade: result.grade,
      mastery: 35,
      answered: 0,
      correct: 0,
      wrong: 0,
      streak: 0,
      lastPracticedAt: null,
    };
    const wrong = Math.max(0, result.total - result.correct);
    const percent = result.total ? Math.round((result.correct / result.total) * 100) : 0;
    const delta = result.correct * 6 - wrong * 9 + (percent >= 80 ? 8 : percent < 50 ? -8 : 0);
    next[masteryKey] = {
      ...previous,
      topic: result.topic || previous.topic,
      lesson: result.lesson || previous.lesson,
      grade: result.grade || previous.grade,
      mastery: clamp(previous.mastery + delta),
      answered: previous.answered + result.total,
      correct: previous.correct + result.correct,
      wrong: previous.wrong + wrong,
      streak: percent >= 80 ? previous.streak + 1 : 0,
      lastPracticedAt: Date.now(),
    };
  });
  return next;
}

function updateReviewQueue(currentQueue = [], topicResults = []) {
  const next = [...currentQueue];
  topicResults.forEach((result) => {
    const wrong = Math.max(0, result.total - result.correct);
    if (!wrong) return;
    const existingIndex = next.findIndex((item) => item.topicId === result.topicId);
    const item = {
      topicId: result.topicId,
      topic: result.topic,
      lesson: result.lesson,
      grade: result.grade,
      wrongCount: wrong + (existingIndex >= 0 ? next[existingIndex].wrongCount : 0),
      nextReviewAt: Date.now() + 1000 * 60 * 60 * 20,
    };
    if (existingIndex >= 0) next[existingIndex] = item;
    else next.push(item);
  });
  return next.sort((a, b) => b.wrongCount - a.wrongCount).slice(0, 12);
}

function examStatsFromResults(examResults = []) {
  const scores = examResults.map((item) => Number(item.scoreFinal || item.scoreEstimated || 0)).filter(Boolean);
  const bestRank = examResults.map((item) => item.rankFinal).filter((rank) => Number.isFinite(rank)).sort((a, b) => a - b)[0] || null;
  return {
    bestScore: scores.length ? Math.max(...scores) : 0,
    lastScore: scores[0] || 0,
    averageScore: scores.length ? Number((scores.reduce((sum, score) => sum + score, 0) / scores.length).toFixed(1)) : 0,
    bestRank,
    completedCount: examResults.length,
  };
}

function protectedRole(current = {}, incoming = {}) {
  if (isDemoAdminProfile(incoming) || isDemoAdminProfile(current)) return "admin";
  const allowedRoles = new Set(["student", "teacher", "parent", "institution", "editor", "admin"]);
  const incomingRole = allowedRoles.has(incoming.role) ? incoming.role : "";
  const sameUser = Boolean(current.userId && incoming.userId && current.userId === incoming.userId);
  if (incomingRole === "admin") return isBtylckAdminIdentity(incoming) ? "admin" : "student";
  if (["editor", "institution", "teacher"].includes(incomingRole)) return incomingRole;
  if (sameUser && current.roleVerified && current.role === "admin" && isBtylckAdminIdentity(current)) return "admin";
  if (sameUser && current.roleVerified && current.role === "editor") return "editor";
  if (sameUser && current.roleVerified && current.role === "institution") return "institution";
  if (sameUser && current.role === "teacher") return "teacher";
  if (incoming.teacherVerification?.status === "approved") return "teacher";
  return incomingRole || "student";
}

function mergeExamResultState(current, result, { includeWrongs = true } = {}) {
  if (!result?.examId) return current;
  const previousResults = current.examResults || [];
  const examResults = [result, ...previousResults.filter((item) => item.id !== result.id && item.examId !== result.examId)].slice(0, 20);
  const wrongsFromExam = includeWrongs ? (result.wrongQuestions || []).map((wrong) => ({ ...wrong, source: "weekly_exam", fixed: false })) : [];
  const nextWrongs = includeWrongs
    ? [
        ...wrongsFromExam,
        ...(current.wrongs || []).filter((wrong) => !wrongsFromExam.some((item) => item.questionId === wrong.questionId && item.examId === wrong.examId)),
      ]
    : current.wrongs;
  return {
    ...current,
    wrongs: nextWrongs,
    topicMastery: updateTopicMastery(current.topicMastery, result.topicResults || []),
    reviewQueue: updateReviewQueue(current.reviewQueue, result.topicResults || []),
    lastExamResult: result,
    weeklyExamAttempts: { ...(current.weeklyExamAttempts || {}), [result.examId]: result },
    examResults,
    examStats: examStatsFromResults(examResults),
  };
}

function readState() {
  try {
    const sessionUserId = currentStorageUserId();
    const stored = sessionUserId ? localStorage.getItem(stateStorageKey(sessionUserId)) : localStorage.getItem(STORAGE_KEY);
    if (!stored) return applyLocalDailyActivity({ ...defaultUser });
    const parsed = JSON.parse(stored);
    const safeParsed = { ...parsed };
    if (safeParsed.role === "admin" && !isBtylckAdminIdentity(safeParsed) && !isDemoAdminProfile(safeParsed)) {
      safeParsed.role = "student";
      safeParsed.roleVerified = false;
    }
    if (["editor", "institution"].includes(safeParsed.role) && !safeParsed.roleVerified && !isDemoAdminProfile(safeParsed)) {
      safeParsed.role = "student";
    }
    const isDemo = localStorage.getItem(DEMO_SESSION_KEY) === "1";
    const needsDemoCoinGrant = (isDemo || safeParsed.coins === 2000) && (safeParsed.demoCoinGrantVersion || 0) < DEMO_COIN_GRANT_VERSION;
    return applyLocalDailyActivity({
      ...defaultUser,
      ...safeParsed,
      ...(needsDemoCoinGrant ? { coins: DEMO_STARTING_COINS, demoCoinGrantVersion: DEMO_COIN_GRANT_VERSION } : {}),
    });
  } catch {
    return applyLocalDailyActivity({ ...defaultUser });
  }
}

export function useGameState() {
  const [state, setState] = useState(readState);
  const [backendError, setBackendError] = useState("");
  const initialStateRef = useRef(state);

  useEffect(() => {
    const key = stateStorageKey(currentStorageUserId(state.userId));
    localStorage.setItem(key, JSON.stringify(state));
    if (!state.userId) localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    initialStateRef.current = state;
  }, [state]);

  useEffect(() => {
    if (!state.userId || String(state.userId).startsWith("demo-") || String(state.userId).startsWith("local-")) return undefined;
    const timer = window.setTimeout(() => {
      saveProgressSnapshot(initialStateRef.current).catch(() => {});
    }, 500);
    return () => window.clearTimeout(timer);
  }, [
    state.userId,
    state.xp,
    state.coins,
    state.hearts,
    state.streak,
    state.solvedQuestions,
    state.correctAnswers,
    state.totalTests,
    state.plan,
    state.isPlus,
    state.usedDailyTests,
    state.lastLimitResetAt,
    state.completedTopics,
    state.completedTasks,
    state.topicMastery,
    state.reviewQueue,
    state.weeklyActivity,
  ]);

  useEffect(() => {
    let active = true;
    async function syncProfileAndStreak() {
      if (!getAccessToken()) {
        setBackendError("");
        return;
      }
      try {
        const initialState = initialStateRef.current;
        const session = getStoredSession();
        const authUser = session?.user;
        const metadata = authUser?.user_metadata || {};
        let storedProfile = await fetchProfile(initialState.userId);
        if (!storedProfile && authUser) {
          const firstName = metadata.firstName || metadata.first_name || metadata.full_name?.split(" ")[0] || brandConfig.defaultFirstName;
          const lastName = metadata.lastName || metadata.last_name || metadata.full_name?.split(" ").slice(1).join(" ") || brandConfig.defaultLastName;
          const usernameSeed = metadata.username || authUser.email?.split("@")[0] || brandConfig.defaultUsername;
          const usernameBase = await suggestProfileUsername(usernameSeed).catch(() => usernameSeed.replace(/[^a-zA-Z0-9_]/g, "").slice(0, 10).toLocaleLowerCase("tr"));
          await upsertProfile({
            ...initialState,
            userId: authUser.id,
            email: authUser.email,
            firstName,
            lastName,
            username: usernameBase || brandConfig.defaultUsername,
            name: metadata.name || metadata.full_name || `${firstName} ${lastName}`.trim(),
            profileImage: metadata.avatar_url || metadata.picture || "",
            googleAvatarUrl: metadata.avatar_url || metadata.picture || "",
            authProvider: authUser.app_metadata?.provider || "email",
          });
          storedProfile = await fetchProfile(authUser.id);
        }
        if (!storedProfile) throw new Error("Supabase profil kaydı bulunamadı.");
        const remoteProfileId = storedProfile?.id || initialState.userId;
        const profile = await handleDailyActivity({ ...initialState, userId: remoteProfileId }).catch((error) => {
          console.warn("KonuKazan daily activity sync skipped:", error?.message || error);
          return null;
        });
        storedProfile = profile || storedProfile;
        const remoteState = { ...initialState, userId: storedProfile?.id || remoteProfileId };
        const dailyActivity = await fetchDailyActivity(remoteState, 21).catch((error) => {
          console.warn("KonuKazan daily activity fetch skipped:", error?.message || error);
          return [];
        });
        const progressSnapshot = await fetchProgressSnapshot(remoteState).catch(() => null);
        const remoteNotes = await fetchUserNotes(remoteState).catch(() => []);
        const remoteExamResults = await fetchUserExamResults(remoteState).catch(() => []);
        const remoteTestResults = await fetchUserTestResults(remoteState).catch(() => []);
        const remoteWrongs = await fetchUserWrongAnswers(remoteState).catch(() => []);
        const remoteStats = await fetchUserStats(remoteState).catch(() => null);
        const remoteSubjectProgress = await fetchSubjectProgress(remoteState).catch(() => []);
        const remoteWeakTopics = await fetchWeakTopics(remoteState).catch(() => []);
        if (!active || !storedProfile) return;
        const activeDates = dailyActivity.map((item) => item.activity_date);
        const computedStreak = streakFromDates(activeDates);
        const todayActivity = dailyActivity.find((item) => item.activity_date === localDateString());
        const remoteSolvedToday = Number(remoteStats?.solved_today || todayActivity?.solved_questions || 0);
        const remoteRole = normalizeRoleForBtylck(storedProfile.role, {
          email: storedProfile.email,
          username: storedProfile.username,
        });
        setState((current) => {
          const remoteUserId = storedProfile.id || current.userId;
          const sameUser = sameProfileIdentity(current, storedProfile);
          const baseState = sameUser ? current : { ...defaultUser };
          const remotePlan = normalizePlanState({
            ...baseState,
            plan: storedProfile.plan || baseState.plan,
            isPlus: storedProfile.is_plus ?? baseState.isPlus,
            plusStartedAt: storedProfile.plus_started_at || baseState.plusStartedAt,
            plusExpiresAt: storedProfile.plus_expires_at || baseState.plusExpiresAt,
            plusSource: storedProfile.plus_source || baseState.plusSource,
            dailyTestLimit: storedProfile.daily_test_limit ?? baseState.dailyTestLimit,
            usedDailyTests: storedProfile.used_daily_tests ?? baseState.usedDailyTests,
            lastLimitResetAt: storedProfile.last_limit_reset_at || baseState.lastLimitResetAt,
            plusBadges: storedProfile.plus_badges || baseState.plusBadges,
          });
          return {
            ...baseState,
            ...remotePlan,
            userId: remoteUserId,
            email: storedProfile.email || baseState.email,
            name: storedProfile.display_name || storedProfile.name || `${storedProfile.first_name || brandConfig.defaultFirstName} ${storedProfile.last_name || brandConfig.defaultLastName}`.trim(),
            displayName: storedProfile.display_name || storedProfile.name || baseState.displayName,
            profileCompleted: Boolean(storedProfile.profile_completed || baseState.profileCompleted),
            firstName: storedProfile.first_name || baseState.firstName,
            lastName: storedProfile.last_name || baseState.lastName,
            username: storedProfile.username || baseState.username,
            role: remoteRole,
            roleVerified: ["admin", "teacher"].includes(remoteRole),
            profileLink: storedProfile.profile_link || (storedProfile.username ? `@${storedProfile.username}` : baseState.profileLink),
            profileImage: storedProfile.avatar_url || baseState.profileImage || "",
            avatarStyle: storedProfile.avatar_url || baseState.profileImage ? "photo" : "default",
            grade: storedProfile.grade || baseState.grade,
            goal: storedProfile.goal || baseState.goal,
            city: storedProfile.city || baseState.city || "",
            district: storedProfile.district || baseState.district || "",
            googleAvatarUrl: baseState.googleAvatarUrl || metadata.avatar_url || metadata.picture || "",
            bio: storedProfile.bio || baseState.bio,
            createdAt: storedProfile.created_at || baseState.createdAt,
            streak: Math.max(storedProfile.streak_count || 0, computedStreak, baseState.streak || 0),
            longestStreak: Math.max(storedProfile.longest_streak || 0, computedStreak, baseState.longestStreak || 0),
            lastActiveDate: storedProfile.last_active_date || baseState.lastActiveDate,
            activeDates,
            dailyGoal: Math.max(Number(remoteStats?.daily_goal || 0), baseState.dailyGoal || 40),
            dailyCompleted: Math.max(baseState.dailyCompleted || 0, Math.ceil(remoteSolvedToday / 8)),
            solvedToday: Math.max(baseState.solvedToday || 0, remoteSolvedToday),
            weeklyActivity: dailyActivity.some((item) => Number(item.solved_questions || 0) > 0)
              ? weeklyQuestionsFromDailyActivity(dailyActivity, baseState.weeklyActivity)
              : weeklyActivityFromDates(activeDates, baseState.weeklyActivity),
            selectedTheme: "gunduz",
            theme: "light",
            authProvider: storedProfile.provider || baseState.authProvider || "email",
            totalTests: Math.max(storedProfile.total_tests || 0, baseState.totalTests || 0),
            correctAnswers: Math.max(storedProfile.total_correct || 0, baseState.correctAnswers || 0),
            xp: Math.max(remoteStats?.total_xp || 0, progressSnapshot?.xp || 0, storedProfile.xp || 0, baseState.xp || 0),
            coins: Math.max(remoteStats?.coins || 0, progressSnapshot?.coins || 0, storedProfile.coins || 0, baseState.coins || 0),
            hearts: Math.max(progressSnapshot?.hearts || 0, baseState.hearts || 0),
            solvedQuestions: Math.max(progressSnapshot?.solved_questions || 0, baseState.solvedQuestions || 0),
            completedTopics: mergeUniqueArrays(baseState.completedTopics, progressSnapshot?.completed_topics),
            completedTasks: mergeUniqueArrays(baseState.completedTasks, progressSnapshot?.completed_tasks),
            topicMastery: { ...(baseState.topicMastery || {}), ...(progressSnapshot?.topic_mastery || {}) },
            profileFrame: progressSnapshot?.topic_mastery?.profileFrame || baseState.profileFrame || "",
            ownedFrames: mergeUniqueArrays(baseState.ownedFrames, progressSnapshot?.topic_mastery?.profileFrame ? [progressSnapshot.topic_mastery.profileFrame] : []),
            reviewQueue: Array.isArray(progressSnapshot?.review_queue) && progressSnapshot.review_queue.length ? progressSnapshot.review_queue : baseState.reviewQueue,
            subjectProgress: remoteSubjectProgress.length ? remoteSubjectProgress : baseState.subjectProgress,
            weakTopics: remoteWeakTopics.length ? remoteWeakTopics : baseState.weakTopics,
            testResults: remoteTestResults.length ? remoteTestResults : baseState.testResults,
            notes: remoteNotes.length ? remoteNotes.map(noteFromRemote) : baseState.notes,
            wrongs: remoteWrongs.length ? [...remoteWrongs, ...(baseState.wrongs || []).filter((wrong) => !remoteWrongs.some((item) => item.questionId === wrong.questionId))] : baseState.wrongs,
            weeklyExamAttempts: remoteExamResults.length
            ? {
                ...(baseState.weeklyExamAttempts || {}),
                ...Object.fromEntries(remoteExamResults.filter(Boolean).map((result) => [result.examId, result])),
              }
            : baseState.weeklyExamAttempts,
            examResults: remoteExamResults.length ? remoteExamResults.filter(Boolean) : baseState.examResults,
            lastExamResult: remoteExamResults[0] || baseState.lastExamResult,
            examStats: remoteExamResults.length ? examStatsFromResults(remoteExamResults.filter(Boolean)) : baseState.examStats,
          };
        });
        setBackendError("");
      } catch (error) {
        if (active) setBackendError(error.message || "Supabase profil/seri sistemi çalışmadı.");
      }
    }
    function handleAuthSession() {
      const nextState = readState();
      initialStateRef.current = nextState;
      setState(nextState);
      syncProfileAndStreak();
    }

    syncProfileAndStreak();
    window.addEventListener("konukazan:auth-session", handleAuthSession);
    return () => {
      active = false;
      window.removeEventListener("konukazan:auth-session", handleAuthSession);
    };
  }, []);

  const update = useCallback((recipe) => {
    setState((current) => {
      const next = typeof recipe === "function" ? recipe(current) : { ...current, ...recipe };
      return { ...next };
    });
  }, []);

  const award = useCallback((xp, coins = Math.max(5, Math.round(xp / 4))) => {
    update((current) => {
      const next = {
        ...current,
        xp: current.xp + xp,
        coins: current.coins + coins,
        dailyCompleted: Math.min(current.dailyGoal, current.dailyCompleted + 1),
        weeklyActivity: bumpTodayActivity(current.weeklyActivity, 1),
      };
      saveProgressSnapshot(next).catch(() => {});
      return next;
    });
  }, [update]);

  const completeDailyQuest = useCallback((quest) => {
    let response = { ok: false, reason: "Bu görev zaten tamamlandı" };
    update((current) => {
      if ((current.completedDailyQuests || []).includes(quest.id)) return current;
      const boosted = current.xpBoosts > 0;
      const xp = boosted ? quest.xp * 2 : quest.xp;
      const coins = quest.coins ?? Math.max(8, Math.round(quest.xp / 3));
      const completedDailyQuests = [...(current.completedDailyQuests || []), quest.id];
      response = { ok: true, reason: `+${xp} XP ve +${coins} coin kazandın` };
      const next = {
        ...current,
        xp: current.xp + xp,
        coins: current.coins + coins,
        xpBoosts: boosted ? current.xpBoosts - 1 : current.xpBoosts,
        completedDailyQuests,
        dailyCompleted: Math.min(current.dailyGoal, completedDailyQuests.filter((id) => !id.includes("bonus")).length),
        weeklyActivity: bumpTodayActivity(current.weeklyActivity, 1),
        mascotMessage: completedDailyQuests.length >= 3
          ? "Harika tempo! Sandığı açıp ödülü kapabilirsin."
          : "Güzel başladın. Bir görev daha seriyi iyice güçlendirir.",
      };
      saveProgressSnapshot(next).catch(() => {});
      return next;
    });
    return response;
  }, [update]);

  const claimDailyChest = useCallback(() => {
    let response = { ok: false, reason: "Sandık için 3 görev gerekiyor" };
    update((current) => {
      if (current.chestOpened) {
        response = { ok: false, reason: "Bugünkü sandık zaten açıldı" };
        return current;
      }
      if (((current.completedDailyQuests || []).filter((id) => !id.includes("bonus")).length) < 3) return current;
      response = { ok: true, reason: "+80 XP ve +45 coin sandıktan çıktı" };
      const next = {
        ...current,
        xp: current.xp + 80,
        coins: current.coins + 45,
        chestOpened: true,
        mascotMessage: "Sandık açıldı! Bugün gerçekten iyi ilerledin.",
      };
      saveProgressSnapshot(next).catch(() => {});
      return next;
    });
    return response;
  }, [update]);

  const loseHeart = useCallback(() => {
    update((current) => ({ ...current, hearts: Math.max(0, current.hearts - 1) }));
  }, [update]);

  const addWrong = useCallback((question, selected) => {
    update((current) => {
      const wrong = {
        id: `${question.id}-${Date.now()}`,
        questionId: question.id,
        grade: question.grade,
        lesson: question.lesson,
        topicId: question.topicId,
        topic: question.topic,
        difficulty: question.difficulty,
        question: question.questionText,
        yourAnswer: selected,
        correctAnswer: question.correctAnswer,
        explanation: question.explanation,
        learningOutcome: question.learningOutcome,
        examTip: question.examTip,
        wrongOptionAnalysis: question.wrongOptionAnalysis,
        discriminativeScore: question.discriminativeScore,
        fixed: false,
      };
      const existing = current.wrongs.filter((item) => item.questionId !== question.id || item.fixed);
      const next = { ...current, wrongs: [wrong, ...existing] };
      recordWrongAnswer(next, wrong).catch(() => {});
      saveProgressSnapshot(next).catch(() => {});
      return next;
    });
  }, [update]);

  const markWrongFixed = useCallback((wrongId) => {
    update((current) => {
      const targetWrong = current.wrongs.find((wrong) => wrong.id === wrongId);
      const next = {
        ...current,
        wrongs: current.wrongs.map((wrong) => (wrong.id === wrongId ? { ...wrong, fixed: true } : wrong)),
      };
      if (targetWrong) markWrongAnswerFixed(next, targetWrong).catch(() => {});
      saveProgressSnapshot(next).catch(() => {});
      return next;
    });
  }, [update]);

  const completeTask = useCallback((topicId, taskId) => {
    update((current) => {
      const taskKey = `${topicId}:${taskId}`;
      const completedTasks = current.completedTasks.includes(taskKey) ? current.completedTasks : [...current.completedTasks, taskKey];
      const topicTaskCount = completedTasks.filter((task) => task.startsWith(`${topicId}:`)).length;
      const completedTopics = topicTaskCount >= 5 && !current.completedTopics.includes(topicId)
        ? [...current.completedTopics, topicId]
        : current.completedTopics;
      return { ...current, completedTasks, completedTopics };
    });
  }, [update]);

  const finishQuiz = useCallback((result) => {
    update((current) => {
      const boosted = current.xpBoosts > 0;
      const xp = boosted ? result.xp * 2 : result.xp;
      const planUsage = recordDailyTestUse(current);
      const next = {
        ...current,
        ...planUsage,
        xp: current.xp + xp,
        coins: current.coins + result.coins,
        xpBoosts: boosted ? current.xpBoosts - 1 : current.xpBoosts,
        dailyCompleted: Math.min(current.dailyGoal, current.dailyCompleted + 1),
        weeklyActivity: bumpTodayActivity(current.weeklyActivity, Math.max(1, result.total || 1)),
        solvedQuestions: current.solvedQuestions + result.total,
        totalTests: (current.totalTests || 0) + 1,
        solvedQuestionIds: Array.from(new Set([...(current.solvedQuestionIds || []), ...(result.questionIds || [])])),
        correctAnswers: current.correctAnswers + result.correct,
        topicMastery: updateTopicMastery(current.topicMastery, result.topicResults || []),
        reviewQueue: updateReviewQueue(current.reviewQueue, result.topicResults || []),
        solvedToday: (current.solvedToday || 0) + (result.total || 0),
        testResults: [
          {
            ...result,
            xp,
            lesson: result.topicResults?.[0]?.lesson || "LGS",
            topic: result.topicResults?.[0]?.topic || "Hızlı test",
            createdAt: new Date().toISOString(),
            resultPath: "/app/results",
          },
          ...(current.testResults || []),
        ].slice(0, 20),
        weakTopics: [
          ...((result.topicResults || [])
            .map((topic) => {
              const total = Number(topic.total || 0);
              const correct = Number(topic.correct || 0);
              const success = total ? Math.round((correct / total) * 100) : 0;
              return {
                subject: topic.lesson || "LGS",
                topic: topic.topic || "Hızlı test",
                topic_id: topic.topicId || result.topicId,
                success_percent: success,
                wrong_count: Math.max(0, total - correct),
                reason: "Son testte bu konuda başarı oranın %80 altında kaldı.",
              };
            })
            .filter((topic) => topic.success_percent < 80 && topic.wrong_count > 0)),
          ...(current.weakTopics || []),
        ].slice(0, 8),
        lastResult: { ...result, xp, boosted },
        mascotMessage: result.percent >= 80
          ? "Çok iyi! Bu sonuç ders yolunda ciddi ilerleme demek."
          : "Yanlışlar öğrenme haritası gibi. Birlikte düzeltebiliriz.",
      };
      recordQuizAttempt(next, { ...result, xp }).catch(() => {});
      saveProgressSnapshot(next).catch(() => {});
      return next;
    });
  }, [update]);

  const finishExam = useCallback((result) => {
    update((current) => {
      if (result.remoteSaved) {
        const next = mergeExamResultState(current, result);
        saveProgressSnapshot(next).catch(() => {});
        return next;
      }
      const previousResults = current.examResults || [];
      const examResults = [result, ...previousResults.filter((item) => item.id !== result.id && item.examId !== result.examId)].slice(0, 20);
      const scores = examResults.map((item) => Number(item.scoreFinal || item.scoreEstimated || 0)).filter(Boolean);
      const bestRank = examResults.map((item) => item.rankFinal).filter((rank) => Number.isFinite(rank)).sort((a, b) => a - b)[0] || null;
      const wrongsFromExam = (result.wrongQuestions || []).map((wrong) => ({ ...wrong, source: "weekly_exam", fixed: false }));
      const nextWrongs = [
        ...wrongsFromExam,
        ...(current.wrongs || []).filter((wrong) => !wrongsFromExam.some((item) => item.questionId === wrong.questionId && item.examId === wrong.examId)),
      ];
      const next = {
        ...current,
        solvedQuestions: current.solvedQuestions + result.total,
        totalTests: (current.totalTests || 0) + 1,
        solvedQuestionIds: Array.from(new Set([...(current.solvedQuestionIds || []), ...(result.questionIds || [])])),
        correctAnswers: current.correctAnswers + result.correct,
        wrongs: nextWrongs,
        topicMastery: updateTopicMastery(current.topicMastery, result.topicResults || []),
        reviewQueue: updateReviewQueue(current.reviewQueue, result.topicResults || []),
        lastExamResult: result,
        weeklyExamAttempts: { ...(current.weeklyExamAttempts || {}), [result.examId]: result },
        examResults,
        examStats: {
          bestScore: Math.max(0, ...scores),
          lastScore: Number(result.scoreFinal || result.scoreEstimated || 0),
          averageScore: scores.length ? Number((scores.reduce((sum, score) => sum + score, 0) / scores.length).toFixed(1)) : 0,
          bestRank,
          completedCount: examResults.length,
        },
        mascotMessage: `Deneme bitti. En zayıf konu: ${result.weakTopic}. Oradan kısa bir görevle toparlayalım.`,
      };
      wrongsFromExam.forEach((wrong) => recordWrongAnswer(next, wrong).catch(() => {}));
      recordExamAttempt(next, result).catch(() => {});
      saveProgressSnapshot(next).catch(() => {});
      return next;
    });
  }, [update]);

  const mergeExamResult = useCallback((result) => {
    update((current) => mergeExamResultState(current, result));
  }, [update]);

  const purchase = useCallback((item) => {
    let response = { ok: false, reason: "Yetersiz coin" };
    update((current) => {
      const repeatable = item.id === "heart-pack";
      if (!repeatable && current.purchasedItems.includes(item.id)) {
        response = { ok: false, reason: "Bu ürün zaten alındı" };
        return current;
      }
      if (current.coins < item.price) {
        response = { ok: false, reason: "Yetersiz coin" };
        return current;
      }
      response = { ok: true, reason: "Satın alındı" };
      return {
        ...current,
        coins: current.coins - item.price,
        hearts: item.id === "heart-pack" ? current.hearts + 5 : current.hearts,
        streakFreeze: item.id === "streak-freeze" ? current.streakFreeze + 1 : current.streakFreeze,
        xpBoosts: item.id === "xp-boost" ? current.xpBoosts + 1 : current.xpBoosts,
        selectedTheme: "gunduz",
        theme: "light",
        ownedThemes: current.ownedThemes?.includes("gunduz") ? current.ownedThemes : [...(current.ownedThemes || []), "gunduz"],
        ownedAvatars: item.id === "purple-avatar" && !current.ownedAvatars.includes("D") ? [...current.ownedAvatars, "D"] : current.ownedAvatars,
        avatar: item.id === "purple-avatar" ? "D" : current.avatar,
        purchasedItems: repeatable ? current.purchasedItems : [...current.purchasedItems, item.id],
        mascotMessage: `${item.name} çantaya eklendi. Bunu doğru zamanda kullanırsan güzel avantaj sağlar.`,
      };
    });
    return response;
  }, [update]);

  const saveProfile = useCallback((profile) => {
    update((current) => {
      const nextUserId = profile.userId || current.userId;
      let savedForUser;
      try {
        const stored = nextUserId ? localStorage.getItem(stateStorageKey(currentStorageUserId(nextUserId))) : null;
        savedForUser = stored ? JSON.parse(stored) : null;
      } catch {
        savedForUser = undefined;
      }
      const base = savedForUser && savedForUser.userId === nextUserId ? { ...defaultUser, ...savedForUser } : current;
      const shouldCreateAccountDate = Boolean(nextUserId || base.userId || profile.profileCompleted || profile.email);
      const createdAt = base.createdAt || profile.createdAt || (shouldCreateAccountDate ? new Date().toISOString() : "");
      const next = { ...base, ...profile, ...normalizePlanState({ ...base, ...profile }), userId: nextUserId, createdAt, selectedTheme: "gunduz", theme: "light", role: protectedRole(base, { ...profile, userId: nextUserId }) };
      upsertProfile(next).catch(() => {});
      if (profile.teacherVerification) submitTeacherVerification(next, profile.teacherVerification).catch(() => {});
      saveProgressSnapshot(next).catch(() => {});
      return next;
    });
  }, [update]);

  const purchasePlusWithCoins = useCallback(() => {
    let response = { ok: false, reason: "Yetersiz coin" };
    update((current) => {
      if (Number(current.coins || 0) < PLUS_COIN_COST) {
        response = { ok: false, reason: `KonuKazan+ için ${PLUS_COIN_COST} coin gerekiyor.` };
        return current;
      }

      const now = new Date();
      const planState = normalizePlanState(current);
      const startedAt = planState.isPlus ? current.plusStartedAt || now.toISOString() : now.toISOString();
      const plusExpiresAt = nextMonthlyPlusExpiry(planState.plusExpiresAt || current.plusExpiresAt, now);
      const plusBadges = Array.from(new Set([...(current.plusBadges || []), PLUS_BADGES[0], "Coin ile Plus"]));
      const next = {
        ...current,
        plan: "plus",
        isPlus: true,
        plusStartedAt: startedAt,
        plusExpiresAt,
        plusSource: "coins",
        dailyTestLimit: null,
        usedDailyTests: 0,
        lastLimitResetAt: localDateString(now),
        plusBadges,
        coins: Number(current.coins || 0) - PLUS_COIN_COST,
        mascotMessage: `KonuKazan+ 1 ay aktif. ${PLUS_COIN_COST} coin harcandı; gerçek para kullanılmadı.`,
      };
      response = {
        ok: true,
        reason: planState.isPlus ? "KonuKazan+ 1 ay uzatıldı" : "KonuKazan+ 1 ay aktif",
        expiresAt: plusExpiresAt,
      };
      updateProfileFields(next, {
        plan: "plus",
        isPlus: true,
        plusStartedAt: startedAt,
        plusExpiresAt,
        plusSource: "coins",
        usedDailyTests: 0,
        plusBadges,
      }).catch(() => {});
      saveProgressSnapshot(next).catch(() => {});
      return next;
    });
    return response;
  }, [update]);

  const saveNote = useCallback((note) => {
    const now = new Date().toISOString();
    const id = note.id || `note-${Date.now()}`;
    const normalized = {
      id,
      userId: state.userId || "demo-user",
      title: (note.title || "").trim() || "Başlıksız Not",
      lesson: note.lesson || "Türkçe",
      topic: note.topic || "",
      type: note.type || "summary",
      content: note.content || "",
      tags: Array.isArray(note.tags) ? note.tags : [],
      isFavorite: Boolean(note.isFavorite),
      createdAt: note.createdAt || now,
      updatedAt: now,
    };
    update((current) => {
      const existing = current.notes || [];
      const next = {
        ...current,
        notes: [normalized, ...existing.filter((item) => item.id !== id)],
      };
      upsertUserNote(next, normalized).catch(() => {});
      return next;
    });
    return normalized;
  }, [state.userId, update]);

  const deleteNote = useCallback((noteId) => {
    update((current) => ({
      ...current,
      notes: (current.notes || []).filter((note) => note.id !== noteId),
    }));
    deleteUserNote(state, noteId).catch(() => {});
  }, [state, update]);

  const toggleNoteFavorite = useCallback((noteId) => {
    update((current) => {
      let changedNote = null;
      const next = {
        ...current,
        notes: (current.notes || []).map((note) => {
          if (note.id !== noteId) return note;
          changedNote = { ...note, isFavorite: !note.isFavorite, updatedAt: new Date().toISOString() };
          return changedNote;
        }),
      };
      if (changedNote) upsertUserNote(next, changedNote).catch(() => {});
      return next;
    });
  }, [update]);

  const resetProgress = useCallback(() => {
    localStorage.removeItem(stateStorageKey(currentStorageUserId(state.userId)));
    if (state.userId) localStorage.removeItem(stateStorageKey(state.userId));
    if (!state.userId) localStorage.removeItem(STORAGE_KEY);
    setState(defaultUser);
  }, [state.userId]);

  const levelInfo = useMemo(() => levelFromXp(state.xp), [state.xp]);
  const accuracy = state.solvedQuestions ? Math.round((state.correctAnswers / state.solvedQuestions) * 100) : 100;

  return {
    state,
    levelInfo,
    accuracy,
    backendError,
    update,
    award,
    loseHeart,
    addWrong,
    markWrongFixed,
    completeTask,
    completeDailyQuest,
    claimDailyChest,
    finishQuiz,
    finishExam,
    mergeExamResult,
    purchase,
    purchasePlusWithCoins,
    saveNote,
    deleteNote,
    toggleNoteFavorite,
    saveProfile,
    resetProgress,
  };
}
