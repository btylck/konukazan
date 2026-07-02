export const PLAN_IDS = {
  FREE: "free",
  PLUS: "plus",
};

export const FEATURES = {
  UNLIMITED_TESTS: "unlimited_tests",
  AI_COACH: "ai_coach",
  DETAILED_WRONG_ANALYSIS: "detailed_wrong_analysis",
  ADVANCED_STATS: "advanced_stats",
  PDF_NOTES: "pdf_notes",
  PROFILE_THEMES: "profile_themes",
  ADVANCED_PREFERENCE_ROBOT: "advanced_preference_robot",
  WEEKLY_SUMMARY: "weekly_summary",
  AD_FREE: "ad_free",
  SPECIAL_BADGES: "special_badges",
  PERSONAL_STUDY_PLAN: "personal_study_plan",
  EXAM_ANALYSIS: "exam_analysis",
};

export const PLAN_LIMITS = {
  [PLAN_IDS.FREE]: {
    dailyTestLimit: 3,
    features: new Set([]),
  },
  [PLAN_IDS.PLUS]: {
    dailyTestLimit: Infinity,
    features: new Set(Object.values(FEATURES)),
  },
};

export const PLUS_BADGES = [
  "KonuKazan+",
  "Kurucu Üye",
  "Seri Ustası",
  "Analizci",
  "Hedef Avcısı",
];

export const PLAN_COPY = {
  [PLAN_IDS.FREE]: {
    label: "Ücretsiz",
    badge: "Free",
    description: "Temel özelliklerle çalışmaya devam ediyorsun.",
  },
  [PLAN_IDS.PLUS]: {
    label: "KonuKazan+",
    badge: "Plus Üye",
    description: "Tüm gelişmiş özelliklerin açık.",
  },
};

export function normalizePlanState(user = {}) {
  const rawPlan = user.plan === PLAN_IDS.PLUS || user.isPlus ? PLAN_IDS.PLUS : PLAN_IDS.FREE;
  const expiresAt = user.plusExpiresAt || user.plus_expires_at || "";
  const expired = rawPlan === PLAN_IDS.PLUS && isExpired(expiresAt);
  const plan = expired ? PLAN_IDS.FREE : rawPlan;
  const todayUsage = resetDailyTestUsageIfNeeded(user);
  const limits = PLAN_LIMITS[plan];
  return {
    ...todayUsage,
    plan,
    isPlus: plan === PLAN_IDS.PLUS,
    plusStartedAt: plan === PLAN_IDS.PLUS ? user.plusStartedAt || user.plus_started_at || "" : "",
    plusExpiresAt: plan === PLAN_IDS.PLUS ? user.plusExpiresAt || user.plus_expires_at || "" : "",
    plusSource: plan === PLAN_IDS.PLUS ? user.plusSource || user.plus_source || "" : "",
    plusBadges: Array.isArray(user.plusBadges) ? user.plusBadges : Array.isArray(user.plus_badges) ? user.plus_badges : [],
    dailyTestLimit: Number.isFinite(limits.dailyTestLimit) ? limits.dailyTestLimit : null,
  };
}

export function getUserPlan(user = {}) {
  const normalized = normalizePlanState(user);
  const copy = PLAN_COPY[normalized.plan] || PLAN_COPY.free;
  const usedDailyTests = Number(normalized.usedDailyTests || 0);
  const limit = normalized.isPlus ? Infinity : Number(normalized.dailyTestLimit || PLAN_LIMITS.free.dailyTestLimit);
  const remainingDailyTests = normalized.isPlus ? Infinity : Math.max(0, limit - usedDailyTests);
  return {
    id: normalized.plan,
    label: copy.label,
    badge: copy.badge,
    description: copy.description,
    isPlus: normalized.isPlus,
    plusStartedAt: normalized.plusStartedAt || "",
    plusExpiresAt: normalized.plusExpiresAt || "",
    plusSource: normalized.plusSource || "",
    dailyTestLimit: limit,
    usedDailyTests,
    remainingDailyTests,
    canStartTest: normalized.isPlus || remainingDailyTests > 0,
    usageLabel: normalized.isPlus ? "Sınırsız" : `${usedDailyTests}/${limit}`,
  };
}

export function canUseFeature(user = {}, featureKey) {
  const plan = getUserPlan(user);
  if (plan.isPlus) return true;
  return Boolean(PLAN_LIMITS[plan.id]?.features?.has(featureKey));
}

export function resetDailyTestUsageIfNeeded(user = {}, now = new Date()) {
  const today = localDateString(now);
  const lastResetAt = user.lastLimitResetAt || user.last_limit_reset_at || "";
  const lastReset = String(lastResetAt).slice(0, 10);
  if (lastReset === today) {
    return {
      usedDailyTests: Number(user.usedDailyTests ?? user.used_daily_tests ?? 0),
      lastLimitResetAt: lastResetAt || today,
    };
  }
  return {
    usedDailyTests: 0,
    lastLimitResetAt: today,
  };
}

export function recordDailyTestUse(user = {}) {
  const normalized = normalizePlanState(user);
  if (normalized.isPlus) return normalized;
  return {
    ...normalized,
    usedDailyTests: Number(normalized.usedDailyTests || 0) + 1,
  };
}

export function buildMockPlusUpgrade(user = {}, now = new Date()) {
  const startedAt = now.toISOString();
  const expires = new Date(now);
  expires.setMonth(expires.getMonth() + 1);
  return {
    ...user,
    plan: PLAN_IDS.PLUS,
    isPlus: true,
    plusStartedAt: user.plusStartedAt || startedAt,
    plusExpiresAt: expires.toISOString(),
    plusSource: "mock",
    dailyTestLimit: null,
    usedDailyTests: 0,
    lastLimitResetAt: localDateString(now),
    plusBadges: Array.from(new Set([...(user.plusBadges || []), "KonuKazan+", "Kurucu Üye"])),
  };
}

export function lockedFeatureMessage(featureLabel = "Bu ozellik") {
  return {
    title: "Bu özellik KonuKazan+ ile açılır",
    description: `${featureLabel}, daha detaylı analiz, sınırsız test ve kişisel çalışma planıyla birlikte KonuKazan+ üyelerine açılır.`,
  };
}

function isExpired(value) {
  if (!value) return false;
  const time = new Date(value).getTime();
  return Number.isFinite(time) && time < Date.now();
}

function localDateString(date = new Date()) {
  const offsetDate = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return offsetDate.toISOString().slice(0, 10);
}
