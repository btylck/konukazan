import { currentSeason, json, requestProfile, SERVICE_ROLE_KEY, SUPABASE_URL, supabase, tierForXp } from "../../server/leagueShared.js";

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

function jsonArray(value) {
  return Array.isArray(value) ? value : [];
}

export default async function handler(req, res) {
  if (req.method !== "POST") return json(res, 405, { ok: false, error: "method_not_allowed" });
  if (!SUPABASE_URL || !SERVICE_ROLE_KEY) return json(res, 200, { ok: false, reason: "missing_supabase_server_env" });

  try {
    const profile = await requestProfile(req);
    if (!profile?.id) return json(res, 401, { ok: false, error: "auth_required" });

    const body = bodyOf(req);
    const topicResults = jsonArray(body.topicResults ?? body.topic_results);
    const questionIds = jsonArray(body.questionIds ?? body.question_ids);
    const total = Math.max(0, numberValue(body.total));
    const correct = Math.max(0, numberValue(body.correct));
    const wrong = Math.max(0, numberValue(body.wrong, Math.max(0, total - correct)));
    const percent = Math.max(0, Math.min(100, numberValue(body.percent)));
    const earnedXp = Math.max(0, numberValue(body.xp ?? body.earnedXp ?? body.earned_xp));
    const earnedCoins = Math.max(0, numberValue(body.coins ?? body.earnedCoins ?? body.earned_coins));
    const topicId = String(body.topicId || body.topic_id || "");
    const grade = String(body.grade || "8. sınıf");
    const firstTopic = topicResults[0] || {};
    const subject = firstTopic.lesson || firstTopic.subject || "LGS";
    const topic = firstTopic.topic || topicId || "Hızlı test";
    const now = new Date().toISOString();
    const today = now.slice(0, 10);
    const season = currentSeason();

    const [existingStatsRows, existingDailyRows, existingMembershipRows] = await Promise.all([
      supabase(`user_stats?profile_id=eq.${encodeURIComponent(profile.id)}&select=total_xp,coins,solved_today,current_streak,last_activity_date&limit=1`).catch(() => []),
      supabase(`daily_activity?user_id=eq.${encodeURIComponent(profile.id)}&activity_date=eq.${today}&select=solved_questions,earned_xp&limit=1`).catch(() => []),
      supabase(`league_memberships?season_id=eq.${encodeURIComponent(season.id)}&user_id=eq.${encodeURIComponent(profile.id)}&select=weekly_xp&limit=1`).catch(() => []),
    ]);
    const existingStats = existingStatsRows?.[0] || {};
    const existingDaily = existingDailyRows?.[0] || {};
    const existingMembership = existingMembershipRows?.[0] || {};
    const previousTotalXp = Math.max(numberValue(existingStats.total_xp), numberValue(profile.xp));
    const nextTotalXp = previousTotalXp + earnedXp;
    const nextCoins = Math.max(numberValue(existingStats.coins), numberValue(profile.coins)) + earnedCoins;
    const nextSolvedToday = (existingStats.last_activity_date === today ? numberValue(existingStats.solved_today) : 0) + total;
    const nextStreak = existingStats.last_activity_date === today
      ? Math.max(numberValue(existingStats.current_streak), 1)
      : existingStats.last_activity_date === new Date(Date.now() - 86400000).toISOString().slice(0, 10)
        ? numberValue(existingStats.current_streak) + 1
        : 1;
    const nextDailyQuestions = numberValue(existingDaily.solved_questions) + total;
    const nextDailyXp = numberValue(existingDaily.earned_xp) + earnedXp;
    const nextWeeklyXp = Math.max(numberValue(existingMembership.weekly_xp) + earnedXp, nextTotalXp);

    const inserted = await supabase("test_results", {
      method: "POST",
      prefer: "return=representation",
      body: {
        profile_id: profile.id,
        subject,
        topic,
        topic_id: topicId,
        grade,
        correct_count: correct,
        wrong_count: wrong,
        total_questions: total,
        score_percent: percent,
        earned_xp: earnedXp,
        earned_coins: earnedCoins,
        question_ids: questionIds,
        topic_results: topicResults,
      },
    });

    await supabase("daily_activity?on_conflict=user_id,activity_date", {
      method: "POST",
      prefer: "resolution=merge-duplicates,return=minimal",
      body: {
        user_id: profile.id,
        activity_date: today,
        solved_questions: nextDailyQuestions,
        earned_xp: nextDailyXp,
        completed_goal: nextDailyQuestions >= 40,
        updated_at: now,
      },
    });

    await supabase("user_stats?on_conflict=profile_id", {
      method: "POST",
      prefer: "resolution=merge-duplicates,return=minimal",
      body: {
        profile_id: profile.id,
        total_xp: nextTotalXp,
        coins: nextCoins,
        daily_goal: 40,
        solved_today: nextSolvedToday,
        current_streak: nextStreak,
        last_activity_date: today,
        updated_at: now,
      },
    });

    await supabase(`profiles?id=eq.${encodeURIComponent(profile.id)}`, {
      method: "PATCH",
      prefer: "return=minimal",
      body: {
        xp: nextTotalXp,
        coins: nextCoins,
        streak: nextStreak,
        streak_count: nextStreak,
        total_tests: numberValue(profile.total_tests) + 1,
        total_correct: numberValue(profile.total_correct) + correct,
        total_wrong: numberValue(profile.total_wrong) + wrong,
        last_active_date: today,
        updated_at: now,
      },
    }).catch(() => {});

    await supabase("league_seasons?on_conflict=id", {
      method: "POST",
      prefer: "resolution=merge-duplicates,return=minimal",
      body: {
        id: season.id,
        name: season.name,
        tier: "bronze",
        starts_at: season.starts_at,
        ends_at: season.ends_at,
        status: "active",
        promotion_cutoff: 10,
      },
    });

    await supabase("league_daily_xp?on_conflict=season_id,user_id,activity_date", {
      method: "POST",
      prefer: "resolution=merge-duplicates,return=minimal",
      body: {
        season_id: season.id,
        user_id: profile.id,
        activity_date: today,
        xp: nextDailyXp,
        source: "quiz_result_api",
        updated_at: now,
      },
    });

    await supabase("league_memberships?on_conflict=season_id,user_id", {
      method: "POST",
      prefer: "resolution=merge-duplicates,return=minimal",
      body: {
        season_id: season.id,
        user_id: profile.id,
        league_tier: tierForXp(nextTotalXp),
        weekly_xp: nextWeeklyXp,
        updated_at: now,
      },
    });

    const memberships = await supabase(`league_memberships?season_id=eq.${encodeURIComponent(season.id)}&select=id,user_id,season_id,league_tier,weekly_xp,promoted,demoted&order=weekly_xp.desc`).catch(() => []);
    const ranked = memberships.map((item, index) => ({
      ...item,
      rank: index + 1,
      promoted: index < 10,
      updated_at: now,
    }));
    if (ranked.length) {
      await supabase("league_memberships?on_conflict=season_id,user_id", {
        method: "POST",
        prefer: "resolution=merge-duplicates,return=minimal",
        body: ranked,
      }).catch(() => {});
    }

    return json(res, 200, {
      ok: true,
      profileId: profile.id,
      testResultId: inserted?.[0]?.id || null,
      totalXp: nextTotalXp,
      weeklyXp: nextWeeklyXp,
      earnedXp,
    });
  } catch (error) {
    return json(res, 500, { ok: false, error: error?.message || "quiz_result_failed" });
  }
}
