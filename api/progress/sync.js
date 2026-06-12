import { json, requestProfile, SERVICE_ROLE_KEY, SUPABASE_URL, supabase } from "../../server/leagueShared.js";

function bodyOf(req) {
  if (!req.body) return {};
  if (typeof req.body === "string") {
    try {
      return JSON.parse(req.body);
    } catch {
      return {};
    }
  }
  return req.body;
}

function numberValue(value, fallback = 0) {
  const number = Number(value);
  return Number.isFinite(number) ? number : fallback;
}

function arrayValue(value) {
  return Array.isArray(value) ? value : [];
}

function objectValue(value) {
  return value && typeof value === "object" && !Array.isArray(value) ? value : {};
}

export default async function handler(req, res) {
  if (req.method !== "POST") return json(res, 405, { ok: false, error: "method_not_allowed" });
  if (!SUPABASE_URL || !SERVICE_ROLE_KEY) return json(res, 200, { ok: false, reason: "missing_supabase_server_env" });

  try {
    const profile = await requestProfile(req);
    if (!profile?.id) return json(res, 401, { ok: false, error: "auth_required" });

    const body = bodyOf(req);
    const now = new Date().toISOString();
    const existing = await supabase(`student_progress?user_id=eq.${encodeURIComponent(profile.id)}&select=topic_mastery,coins,xp,streak&limit=1`).catch(() => []);
    const existingProgress = existing?.[0] || {};
    const existingMastery = objectValue(existingProgress.topic_mastery);
    const incomingMastery = objectValue(body.topicMastery ?? body.topic_mastery);
    const progressRow = {
      user_id: profile.id,
      xp: Math.max(numberValue(body.xp), numberValue(profile.xp), numberValue(existingProgress.xp)),
      coins: Math.max(numberValue(body.coins), numberValue(profile.coins), numberValue(existingProgress.coins)),
      hearts: Math.max(0, numberValue(body.hearts, 5)),
      streak: Math.max(numberValue(body.streak), 0),
      solved_questions: Math.max(numberValue(body.solvedQuestions ?? body.solved_questions), 0),
      correct_answers: Math.max(numberValue(body.correctAnswers ?? body.correct_answers), 0),
      completed_topics: arrayValue(body.completedTopics ?? body.completed_topics),
      completed_tasks: arrayValue(body.completedTasks ?? body.completed_tasks),
      topic_mastery: {
        ...existingMastery,
        ...incomingMastery,
        profileFrame: incomingMastery.profileFrame || body.profileFrame || existingMastery.profileFrame || "",
        leagueRewardFrame: incomingMastery.leagueRewardFrame || existingMastery.leagueRewardFrame || "",
        leagueRewardSeason: incomingMastery.leagueRewardSeason || existingMastery.leagueRewardSeason || "",
        leagueRewardClaimedAt: incomingMastery.leagueRewardClaimedAt || existingMastery.leagueRewardClaimedAt || null,
      },
      review_queue: arrayValue(body.reviewQueue ?? body.review_queue),
      weekly_activity: arrayValue(body.weeklyActivity ?? body.weekly_activity),
      updated_at: now,
    };

    await supabase("student_progress?on_conflict=user_id", {
      method: "POST",
      prefer: "resolution=merge-duplicates,return=minimal",
      body: progressRow,
    });

    await supabase(`profiles?id=eq.${encodeURIComponent(profile.id)}`, {
      method: "PATCH",
      prefer: "return=minimal",
      body: {
        xp: progressRow.xp,
        coins: progressRow.coins,
        hearts: progressRow.hearts,
        streak: progressRow.streak,
        total_tests: Math.max(numberValue(body.totalTests ?? body.total_tests), 0),
        total_correct: progressRow.correct_answers,
        total_wrong: Math.max(0, progressRow.solved_questions - progressRow.correct_answers),
        updated_at: now,
      },
    }).catch(() => {});

    await supabase("user_stats?on_conflict=profile_id", {
      method: "POST",
      prefer: "resolution=merge-duplicates,return=minimal",
      body: {
        profile_id: profile.id,
        total_xp: progressRow.xp,
        coins: progressRow.coins,
        daily_goal: Math.max(numberValue(body.dailyGoal ?? body.daily_goal, 40), 1),
        solved_today: Math.max(numberValue(body.solvedToday ?? body.solved_today), 0),
        current_streak: progressRow.streak,
        last_activity_date: new Date().toISOString().slice(0, 10),
        updated_at: now,
      },
    }).catch(() => {});

    return json(res, 200, { ok: true, userId: profile.id, xp: progressRow.xp });
  } catch (error) {
    return json(res, 500, { ok: false, error: error?.message || "progress_sync_failed" });
  }
}
