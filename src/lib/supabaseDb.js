import { clerkUserEmail, normalizeRoleForBtylck } from "../config/adminAccess";
import { brandConfig } from "../config/brand";
import { normalizePlanState } from "./plans";
import { getAccessToken, getStoredSession, isClerkSession, SUPABASE_ANON_KEY, SUPABASE_URL, supabaseReady } from "./supabaseAuth";

function headers({ prefer } = {}) {
  const token = getAccessToken();
  return {
    apikey: SUPABASE_ANON_KEY,
    Authorization: token ? `Bearer ${token}` : `Bearer ${SUPABASE_ANON_KEY}`,
    "Content-Type": "application/json",
    ...(prefer ? { Prefer: prefer } : {}),
  };
}

async function rest(path, { method = "GET", body, prefer } = {}) {
  if (!supabaseReady) throw new Error("Canlı veritabanı bağlantısı hazır değil.");
  const response = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, {
    method,
    headers: headers({ prefer }),
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await response.text();
  const data = text ? JSON.parse(text) : null;
  if (!response.ok) {
    throw new Error(data?.message || data?.hint || "Veritabanı işlemi tamamlanamadı.");
  }
  return { ok: true, data };
}

async function rpc(functionName, body = {}) {
  if (!supabaseReady) throw new Error("Canlı veritabanı bağlantısı hazır değil.");
  const response = await fetch(`${SUPABASE_URL}/rest/v1/rpc/${functionName}`, {
    method: "POST",
    headers: headers(),
    body: JSON.stringify(body),
  });
  const text = await response.text();
  const data = text ? JSON.parse(text) : null;
  if (!response.ok) {
    throw new Error(data?.message || data?.hint || "Veritabanı işlemi tamamlanamadı.");
  }
  return data;
}

function normalizeRpcJson(data) {
  if (Array.isArray(data)) return data[0] || null;
  return data;
}

function currentUserId(fallbackId) {
  const session = getStoredSession();
  if (isClerkSession(session)) {
    if (isUuid(fallbackId)) return fallbackId;
    const profileId = session?.profileId || session?.profile_id || session?.user?.profileId || session?.user?.profile_id || "";
    return isUuid(profileId) ? profileId : "";
  }
  return session?.user?.id || session?.session?.user?.id || fallbackId;
}

function hasRemoteUser(fallbackId) {
  const userId = currentUserId(fallbackId);
  return Boolean(supabaseReady && isUuid(userId) && !String(userId).startsWith("demo-") && !String(userId).startsWith("local-"));
}

function isUuid(value) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(String(value || ""));
}

function currentClerkUserId() {
  const session = getStoredSession();
  return isClerkSession(session) ? session?.user?.id || "" : "";
}

function clerkUserFromSdk(user) {
  const email = clerkUserEmail(user);
  const firstName = user?.firstName || "";
  const lastName = user?.lastName || "";
  const fullName = user?.fullName || `${firstName} ${lastName}`.trim() || email.split("@")[0] || brandConfig.defaultStudentName;
  const role = normalizeRoleForBtylck(user?.publicMetadata?.role || user?.unsafeMetadata?.role, {
    email,
    username: user?.username,
  });
  return {
    id: user?.id,
    email,
    firstName,
    lastName,
    username: user?.username || email.split("@")[0] || brandConfig.defaultUsername,
    fullName,
    avatarUrl: user?.imageUrl || "",
    role,
  };
}

function encodeValue(value) {
  return encodeURIComponent(String(value ?? ""));
}

function roundNumber(value, digits = 2) {
  return Number((Number(value) || 0).toFixed(digits));
}

function normalizeRankingRow(row, userId) {
  return {
    id: row.id || `${row.exam_id}-${row.user_id}`,
    attemptId: row.attempt_id,
    userId: row.user_id,
    name: row.display_name || row.username || "Öğrenci",
    username: row.username || "ogrenci",
    avatarUrl: row.avatar_url || "",
    profileFrame: row.profileFrame || row.profile_frame || row.topic_mastery?.profileFrame || "",
    score: roundNumber(row.final_score, 1),
    net: roundNumber(row.total_net),
    duration: row.duration_used || 0,
    rank: row.rank,
    isCurrentUser: row.user_id === userId,
    badge: row.rank <= 3 ? "Haftanın derecesi" : "Katılımcı",
  };
}

function localDateString(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export async function upsertProfile(profile) {
  const userId = currentUserId(profile.userId);
  const clerkUserId = currentClerkUserId();
  const usingClerk = Boolean(clerkUserId);
  if (!supabaseReady || (!usingClerk && !userId) || String(userId).startsWith("demo-") || String(userId).startsWith("local-")) return { ok: true, local: true, data: [profile] };
  const firstName = profile.firstName || profile.first_name || profile.name?.split(" ")[0] || brandConfig.defaultFirstName;
  const lastName = profile.lastName || profile.last_name || profile.name?.split(" ").slice(1).join(" ") || brandConfig.defaultLastName;
  const username = (profile.username || profile.profileLink || brandConfig.defaultUsername).replace("@", "").toLocaleLowerCase("tr");
  const usernameCheck = await validateProfileUsername(username, isUuid(userId) ? userId : null);
  if (!usernameCheck?.ok) throw new Error(usernameCheck?.message || "Bu kullanıcı adı uygun değil.");
  const displayName = profile.displayName || profile.display_name || profile.name || `${firstName} ${lastName}`.trim() || brandConfig.defaultStudentName;
  const planState = normalizePlanState(profile);
  return rest(usingClerk ? "profiles?on_conflict=clerk_user_id" : "profiles", {
    method: "POST",
    prefer: "resolution=merge-duplicates,return=representation",
    body: {
      ...(usingClerk ? { clerk_user_id: clerkUserId } : { id: userId, user_id: userId }),
      email: profile.email,
      username,
      first_name: firstName,
      last_name: lastName,
      display_name: displayName,
      name: displayName,
      role: profile.role || "student",
      grade: profile.grade,
      goal: profile.goal,
      city: profile.city || null,
      district: profile.district || null,
      provider: usingClerk ? "clerk" : profile.authProvider || profile.provider || "email",
      avatar_url: profile.profileImage || null,
      profile_completed: Boolean(profile.profileCompleted || profile.profile_completed),
      bio: profile.bio || null,
      profile_link: `@${username}`,
      theme: "light",
      plan: planState.plan,
      is_plus: planState.isPlus,
      plus_started_at: planState.plusStartedAt || null,
      plus_expires_at: planState.plusExpiresAt || null,
      plus_source: planState.plusSource || null,
      daily_test_limit: planState.dailyTestLimit,
      used_daily_tests: planState.usedDailyTests || 0,
      last_limit_reset_at: planState.lastLimitResetAt || null,
      plus_badges: planState.plusBadges || [],
      xp: profile.xp || 0,
      coins: profile.coins || 0,
      hearts: profile.hearts || 5,
      streak: profile.streak || profile.streak_count || 0,
      total_tests: profile.totalTests || profile.total_tests || 0,
      total_correct: profile.correctAnswers || profile.total_correct || 0,
      total_wrong: Math.max(0, (profile.solvedQuestions || 0) - (profile.correctAnswers || 0)),
      best_lesson: profile.bestLesson || profile.best_lesson || null,
      weak_topic: profile.weakTopic || profile.weak_topic || null,
    },
  });
}

export async function fetchProfile(userId) {
  const id = currentUserId(userId);
  const clerkUserId = currentClerkUserId();
  if (!supabaseReady || (!id && !clerkUserId) || String(id).startsWith("demo-") || String(id).startsWith("local-")) return null;
  const path = clerkUserId
    ? `profiles?clerk_user_id=eq.${encodeValue(clerkUserId)}&select=*&limit=1`
    : `profiles?id=eq.${encodeValue(id)}&select=*&limit=1`;
  return rest(path).then((result) => result.data?.[0] || null);
}

export async function updateProfileFields(state, fields) {
  const userId = currentUserId(state.userId);
  const clerkUserId = currentClerkUserId();
  if (!supabaseReady || (!userId && !clerkUserId) || String(userId).startsWith("demo-") || String(userId).startsWith("local-")) return { ok: true, local: true, data: [{ ...state, ...fields }] };
  const profileId = isUuid(userId) ? userId : (await fetchProfile(userId))?.id;
  if (!profileId) throw new Error("Supabase profil kaydı bulunamadı.");
  const username = fields.username ? fields.username.replace("@", "").toLocaleLowerCase("tr") : "";
  if (username) {
    const usernameCheck = await validateProfileUsername(username, profileId);
    if (!usernameCheck?.ok) throw new Error(usernameCheck?.message || "Bu kullanıcı adı uygun değil.");
  }
  const displayName = fields.displayName || fields.name;
  const planState = normalizePlanState({ ...state, ...fields });
  return rest(`profiles?id=eq.${encodeValue(profileId)}`, {
    method: "PATCH",
    prefer: "return=representation",
    body: {
      ...(username ? { username, profile_link: `@${username}` } : {}),
      ...(fields.firstName ? { first_name: fields.firstName } : {}),
      ...(fields.lastName ? { last_name: fields.lastName } : {}),
      ...(fields.firstName || fields.lastName ? { name: `${fields.firstName || state.firstName || ""} ${fields.lastName || state.lastName || ""}`.trim() || brandConfig.defaultStudentName } : {}),
      ...(displayName ? { display_name: displayName, name: displayName } : {}),
      ...(fields.profileImage ? { avatar_url: fields.profileImage } : {}),
      ...(fields.grade ? { grade: fields.grade } : {}),
      ...(fields.goal ? { goal: fields.goal } : {}),
      ...(fields.city != null ? { city: fields.city || null } : {}),
      ...(fields.district != null ? { district: fields.district || null } : {}),
      ...(fields.profileCompleted != null ? { profile_completed: Boolean(fields.profileCompleted) } : {}),
      ...(fields.bio != null ? { bio: fields.bio } : {}),
      ...(fields.theme ? { theme: fields.theme } : {}),
      ...(fields.plan || fields.isPlus != null || fields.plusStartedAt || fields.plusExpiresAt || fields.plusSource || fields.usedDailyTests != null || fields.plusBadges ? {
        plan: planState.plan,
        is_plus: planState.isPlus,
        plus_started_at: fields.plusStartedAt || state.plusStartedAt || null,
        plus_expires_at: fields.plusExpiresAt || state.plusExpiresAt || null,
        plus_source: fields.plusSource || state.plusSource || null,
        daily_test_limit: planState.dailyTestLimit,
        used_daily_tests: planState.usedDailyTests || 0,
        last_limit_reset_at: planState.lastLimitResetAt || null,
        plus_badges: planState.plusBadges || [],
      } : {}),
      updated_at: new Date().toISOString(),
    },
  });
}

export async function validateProfileUsername(username, currentUser = null) {
  if (!supabaseReady) return { ok: true, username };
  const currentProfileId = currentUser || currentUserId();
  const result = await rpc("validate_profile_username", {
    p_username: username,
    p_current_user: isUuid(currentProfileId) ? currentProfileId : null,
  });
  return normalizeRpcJson(result);
}

export async function suggestProfileUsername(seed) {
  if (!supabaseReady) return String(seed || brandConfig.defaultUsername).replace(/[^a-zA-Z0-9_]/g, "").slice(0, 10).toLocaleLowerCase("tr") || brandConfig.defaultUsername;
  const result = await rpc("suggest_profile_username", { p_seed: seed });
  return normalizeRpcJson(result);
}

export async function ensureClerkProfile(rawUser) {
  if (!supabaseReady) return null;
  const clerkUser = clerkUserFromSdk(rawUser);
  if (!clerkUser.id) return null;
  const now = new Date().toISOString();
  const usernameSeed = clerkUser.username || clerkUser.email.split("@")[0] || brandConfig.defaultUsername;
  const defaultBrandAvatar = brandConfig.profileImage || brandConfig.appIcon || "/brand/konukazan-icon.png";

  const rpcProfile = await rpc("sync_clerk_profile", {
    p_clerk_user_id: clerkUser.id,
    p_email: clerkUser.email,
    p_username_seed: usernameSeed,
    p_first_name: clerkUser.firstName || "",
    p_last_name: clerkUser.lastName || "",
    p_full_name: clerkUser.fullName || "",
    p_avatar_url: defaultBrandAvatar,
    p_role: clerkUser.role || "student",
  }).catch((error) => {
    console.error("KonuKazan Clerk profile RPC failed", error);
    return null;
  });
  const syncedProfile = normalizeRpcJson(rpcProfile);
  if (syncedProfile?.id) return syncedProfile;

  const existingByClerk = await rest(`profiles?clerk_user_id=eq.${encodeValue(clerkUser.id)}&select=*&limit=1`)
    .then((result) => result.data?.[0] || null)
    .catch(() => null);
  const existingByEmail = !existingByClerk && clerkUser.email
    ? await rest(`profiles?email=eq.${encodeValue(clerkUser.email)}&select=*&limit=1`)
      .then((result) => result.data?.[0] || null)
      .catch(() => null)
    : null;
  const existing = existingByClerk || existingByEmail;
  const username = existing?.username || await suggestProfileUsername(usernameSeed).catch(() => String(usernameSeed).replace(/[^a-zA-Z0-9_]/g, "").slice(0, 10).toLocaleLowerCase("tr") || brandConfig.defaultUsername);
  const firstName = clerkUser.firstName || existing?.first_name || clerkUser.fullName.split(" ")[0] || brandConfig.defaultFirstName;
  const lastName = clerkUser.lastName || existing?.last_name || clerkUser.fullName.split(" ").slice(1).join(" ") || brandConfig.defaultLastName;
  const displayName = clerkUser.fullName || existing?.display_name || existing?.name || `${firstName} ${lastName}`.trim() || brandConfig.defaultStudentName;
  const payload = {
    clerk_user_id: clerkUser.id,
    email: clerkUser.email || existing?.email || null,
    username,
    profile_link: `@${username}`,
    first_name: firstName,
    last_name: lastName,
    display_name: displayName,
    name: displayName,
    full_name: displayName,
    role: clerkUser.role || existing?.role || "student",
    provider: "clerk",
    avatar_url: isLegacyBrandAvatar(existing?.avatar_url) ? defaultBrandAvatar : (existing?.avatar_url || defaultBrandAvatar),
    profile_completed: Boolean(existing?.profile_completed),
    theme: "light",
    plan: existing?.plan || "free",
    is_plus: Boolean(existing?.is_plus),
    plus_started_at: existing?.plus_started_at || null,
    plus_expires_at: existing?.plus_expires_at || null,
    plus_source: existing?.plus_source || null,
    daily_test_limit: existing?.daily_test_limit || 3,
    used_daily_tests: existing?.used_daily_tests || 0,
    last_limit_reset_at: existing?.last_limit_reset_at || null,
    plus_badges: existing?.plus_badges || [],
    last_login_at: now,
    last_seen_at: now,
    login_count: (Number(existing?.login_count) || 0) + 1,
    updated_at: now,
  };

  const profileWrite = existing?.id
    ? rest(`profiles?id=eq.${encodeValue(existing.id)}&select=*`, {
      method: "PATCH",
      prefer: "return=representation",
      body: payload,
    })
    : rest("profiles?on_conflict=clerk_user_id&select=*", {
      method: "POST",
      prefer: "resolution=merge-duplicates,return=representation",
      body: payload,
    });
  const upserted = await profileWrite.catch((error) => {
    console.error("KonuKazan Clerk profile upsert failed", error);
    throw error;
  });

  return upserted.data?.[0] || { ...existing, ...payload } || null;
}

function isLegacyBrandAvatar(value = "") {
  const url = String(value || "").toLowerCase();
  return !url ||
    url.includes("/images/konukazan-profile") ||
    url.includes("/images/konukazan-coach-profile") ||
    url.includes("/brand/konukazan-icon") ||
    url.includes("/icons/png/app/main-icon") ||
    url.includes("/icons/svg/konukazan-") ||
    url.includes("profile-placeholder") ||
    url.includes("default-profile") ||
    url.includes("gravatar.com/avatar") ||
    url.includes("ui-avatars.com") ||
    url.includes("dicebear") ||
    url.includes("avatar.vercel") ||
    url.includes("initial") ||
    url.includes("img.clerk.com") ||
    url.includes("images.clerk.dev");
}

function profileToLeaguePlayer(row = {}, currentProfileId = "") {
  const username = String(row.username || row.profile_link || row.email?.split("@")[0] || "ogrenci").replace("@", "");
  const xp = Number(row.weeklyXp || row.weekly_xp || row.xp) || 0;
  return {
    id: row.id || row.clerk_user_id || username,
    clerk_user_id: row.clerk_user_id || "",
    name: row.display_name || row.name || row.full_name || username,
    display_name: row.display_name || row.name || row.full_name || username,
    username,
    email: row.email || "",
    xp,
    weeklyXp: xp,
    todayXp: Number(row.todayXp || row.today_xp || 0),
    dailyXp: Array.isArray(row.dailyXp) ? row.dailyXp : [],
    avatarUrl: row.avatar_url || "",
    streak: Number(row.streak || row.streak_count || 0),
    level: Math.max(1, Math.floor(xp / 100) + 1),
    role: row.role || "student",
    tier: row.tier || "bronze",
    tierLabel: row.tierLabel || row.tier_label || "",
    rank: row.rank || null,
    promoted: Boolean(row.promoted),
    demoted: Boolean(row.demoted),
    isRival: Boolean(row.isRival || row.is_rival),
    suspicious: Boolean(row.suspicious),
    created_at: row.created_at || null,
    updated_at: row.updated_at || null,
    last_login_at: row.last_login_at || null,
    badge: row.role === "admin" ? "Admin" : "Bronz",
    isCurrentUser: row.id === currentProfileId,
  };
}

export async function fetchLeagueState(state = {}, limit = 100) {
  const token = getAccessToken();
  const payload = await fetch(`/api/league/state?limit=${Math.min(Math.max(Number(limit) || 100, 1), 300)}`, {
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  })
    .then((response) => response.ok ? response.json() : null)
    .catch(() => null);
  if (!payload?.ok || !Array.isArray(payload.users)) return null;
  const userId = currentUserId(state.userId);
  return {
    ...payload,
    users: payload.users.map((row) => profileToLeaguePlayer(row, userId)),
  };
}

export async function fetchLeagueProfiles(state = {}, limit = 50) {
  const persistentState = await fetchLeagueState(state, limit).catch(() => null);
  if (persistentState?.users) return persistentState.users;
  const userId = currentUserId(state.userId);
  const safeLimit = Math.min(Math.max(Number(limit) || 50, 1), 100);
  const serverRows = await fetch(`/api/league/profiles?limit=${Math.min(Math.max(Number(limit) || 50, 1), 100)}`)
    .then((response) => response.ok ? response.json() : null)
    .then((payload) => Array.isArray(payload?.users) ? payload.users : null)
    .catch(() => null);
  if (serverRows) return serverRows.map((row) => profileToLeaguePlayer(row, userId));
  if (!supabaseReady) return [];
  const rows = await rpc("league_profiles", { p_limit: limit }).catch(async () => {
    const leaderboard = await rest(`public_leaderboard_profiles?select=id,username,profile_link,display_name,avatar_url,xp,streak,updated_at&order=xp.desc&limit=${safeLimit}`)
      .catch(() => null);
    if (Array.isArray(leaderboard?.data) && leaderboard.data.length) return leaderboard.data;
    const result = await rest(`profiles?select=id,clerk_user_id,email,username,profile_link,display_name,name,full_name,avatar_url,xp,streak,streak_count,role,updated_at&order=xp.desc&limit=${safeLimit}`)
      .catch(() => ({ data: [] }));
    return result.data || [];
  });
  return (Array.isArray(rows) ? rows : []).map((row) => profileToLeaguePlayer(row, userId));
}

export async function toggleLeagueRival(rivalUserId, active) {
  const token = getAccessToken();
  const response = await fetch("/api/league/rivals", {
    method: active ? "POST" : "DELETE",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify({ rivalUserId }),
  });
  const payload = await response.json().catch(() => null);
  if (!response.ok || !payload?.ok) throw new Error(payload?.error || "Rakip kaydı güncellenemedi.");
  return payload;
}

export async function claimLeagueReward() {
  const token = getAccessToken();
  const response = await fetch("/api/league/reward", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  });
  const payload = await response.json().catch(() => null);
  if (!response.ok || !payload?.ok) throw new Error(payload?.error || "Lig ödülü alınamadı.");
  return payload;
}

export async function fetchPublicProfile(identifier, state = {}) {
  const profileKey = String(identifier || "").replace("@", "").trim();
  if (!profileKey) return null;
  const serverProfile = await fetch(`/api/profile/public?username=${encodeURIComponent(profileKey)}`)
    .then((response) => response.ok ? response.json() : null)
    .then((payload) => payload?.profile || null)
    .catch(() => null);
  if (serverProfile) return profileToLeaguePlayer(serverProfile, currentUserId(state.userId));
  const leagueProfiles = await fetchLeagueProfiles(state, 100).catch(() => []);
  return leagueProfiles.find((profile) => (
    profile.username === profileKey ||
    profile.id === profileKey ||
    profile.clerk_user_id === profileKey ||
    String(profile.name || "").toLowerCase() === profileKey.toLowerCase()
  )) || null;
}

export async function fetchAdminOverview(state = {}) {
  const session = getStoredSession();
  const adminEmail = state.email || session?.user?.email || "";
  const token = getAccessToken();
  const serverOverview = await fetch("/api/admin/import-clerk-users", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(adminEmail ? { "X-KonuKazan-Admin-Email": adminEmail } : {}),
    },
    body: JSON.stringify({ adminEmail }),
  })
    .then(async (response) => {
      const payload = await response.json().catch(() => null);
      if (payload) return { ...payload, status: response.status, httpOk: response.ok };
      return response.ok ? { ok: true, status: response.status, httpOk: true } : { ok: false, status: response.status, httpOk: false, error: "admin_overview_failed" };
    })
    .catch((error) => ({
      ok: false,
      error: error?.message || "admin_api_unreachable",
      httpOk: false,
    }));
  if (serverOverview?.ok) return serverOverview;
  if (!supabaseReady) return serverOverview;

  try {
    const directOverview = normalizeRpcJson(await rpc("admin_overview", {}));
    if (!directOverview) return serverOverview;
    return {
      ...directOverview,
      ok: true,
      source: "supabase_rpc",
      importWarning: serverOverview?.error || serverOverview?.reason || "",
    };
  } catch (error) {
    return serverOverview || {
      ok: false,
      error: error?.message || "admin_overview_failed",
    };
  }
}

export async function handleDailyActivity(state) {
  const userId = currentUserId(state.userId);
  if (!hasRemoteUser(userId)) return null;
  return rpc("handle_daily_activity", { p_activity_date: localDateString() });
}

export async function fetchDailyActivity(state, days = 14) {
  const userId = currentUserId(state.userId);
  if (!hasRemoteUser(userId)) return [];
  const since = new Date();
  since.setDate(since.getDate() - days);
  const result = await rest(`daily_activity?user_id=eq.${encodeValue(userId)}&activity_date=gte.${localDateString(since)}&select=activity_date,solved_questions,earned_xp,completed_goal&order=activity_date.asc`);
  return result.data || [];
}

export async function fetchUserStats(state = {}) {
  const userId = currentUserId(state.userId);
  if (!hasRemoteUser(userId)) return null;
  const result = await rest(`user_stats?profile_id=eq.${encodeValue(userId)}&select=*&limit=1`).catch(() => ({ data: [] }));
  return result.data?.[0] || null;
}

export async function fetchSubjectProgress(state = {}) {
  const userId = currentUserId(state.userId);
  if (!hasRemoteUser(userId)) return [];
  const result = await rest(`subject_progress?profile_id=eq.${encodeValue(userId)}&select=*&order=updated_at.desc`).catch(() => ({ data: [] }));
  return result.data || [];
}

export async function fetchWeakTopics(state = {}) {
  const userId = currentUserId(state.userId);
  if (!hasRemoteUser(userId)) return [];
  const result = await rest(`weak_topics?profile_id=eq.${encodeValue(userId)}&success_percent=lt.80&select=*&order=success_percent.asc,updated_at.desc&limit=8`).catch(() => ({ data: [] }));
  return result.data || [];
}

export async function fetchUserTestResults(state = {}, limit = 10) {
  const userId = currentUserId(state.userId);
  if (!hasRemoteUser(userId)) return [];
  const result = await rest(`test_results?profile_id=eq.${encodeValue(userId)}&select=*&order=created_at.desc&limit=${limit}`).catch(() => ({ data: [] }));
  return (result.data || []).map((row) => ({
    id: row.id,
    topicId: row.topic_id,
    lesson: row.subject || "LGS",
    topic: row.topic || "Hızlı test",
    total: row.total_questions || 0,
    correct: row.correct_count || 0,
    wrong: row.wrong_count || 0,
    percent: row.score_percent || 0,
    xp: row.earned_xp || 0,
    coins: row.earned_coins || 0,
    questionIds: Array.isArray(row.question_ids) ? row.question_ids : [],
    topicResults: Array.isArray(row.topic_results) ? row.topic_results : [],
    createdAt: row.created_at,
    resultPath: "/app/results",
  }));
}

export async function recordWatchedVideo(state = {}, video = {}) {
  const userId = currentUserId(state.userId);
  if (!hasRemoteUser(userId) || !video?.id) return { ok: false, local: true };
  return rest("watched_videos?on_conflict=profile_id,video_id", {
    method: "POST",
    prefer: "resolution=merge-duplicates,return=minimal",
    body: {
      profile_id: userId,
      video_id: String(video.id),
      subject: video.subject || null,
      topic: video.topic || null,
      watched_at: new Date().toISOString(),
    },
  });
}

export async function saveProgressSnapshot(state) {
  const token = getAccessToken();
  const serverSync = token ? await fetch("/api/progress/sync", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      xp: state.xp,
      coins: state.coins,
      hearts: state.hearts,
      streak: state.streak,
      solvedQuestions: state.solvedQuestions,
      correctAnswers: state.correctAnswers,
      completedTopics: state.completedTopics,
      completedTasks: state.completedTasks,
      topicMastery: state.topicMastery,
      profileFrame: state.profileFrame,
      reviewQueue: state.reviewQueue,
      weeklyActivity: state.weeklyActivity,
      totalTests: state.totalTests,
      dailyGoal: state.dailyGoal || 40,
      solvedToday: state.solvedToday || 0,
    }),
  })
    .then((response) => response.json().catch(() => ({ ok: false })))
    .catch(() => null) : null;
  if (serverSync?.ok) return serverSync;

  let userId = currentUserId(state.userId);
  if (!hasRemoteUser(userId)) {
    const profile = await upsertProfile(state).catch(() => null);
    userId = currentUserId(profile?.data?.[0]?.id || profile?.id || state.userId);
  }
  if (!hasRemoteUser(userId)) return { ok: false, local: true };
  const progressBody = {
    user_id: userId,
    xp: state.xp,
    coins: state.coins,
    hearts: state.hearts,
    streak: state.streak,
    solved_questions: state.solvedQuestions,
    correct_answers: state.correctAnswers,
    completed_topics: state.completedTopics,
    completed_tasks: state.completedTasks,
    topic_mastery: state.topicMastery,
    review_queue: state.reviewQueue,
    weekly_activity: state.weeklyActivity,
    updated_at: new Date().toISOString(),
  };
  const progress = await rest("student_progress", {
    method: "POST",
    prefer: "resolution=merge-duplicates,return=minimal",
    body: progressBody,
  });
  await rest(`profiles?id=eq.${encodeValue(userId)}`, {
    method: "PATCH",
    prefer: "return=minimal",
    body: {
      xp: state.xp || 0,
      coins: state.coins || 0,
      hearts: state.hearts || 0,
      streak: state.streak || 0,
      total_tests: state.totalTests || 0,
      total_correct: state.correctAnswers || 0,
      total_wrong: Math.max(0, (state.solvedQuestions || 0) - (state.correctAnswers || 0)),
      weak_topic: state.reviewQueue?.[0]?.topic || state.lastExamResult?.weakTopic || null,
      updated_at: new Date().toISOString(),
    },
  }).catch(() => {});
  await rest("user_stats?on_conflict=profile_id", {
    method: "POST",
    prefer: "resolution=merge-duplicates,return=minimal",
    body: {
      profile_id: userId,
      total_xp: state.xp || 0,
      coins: state.coins || 0,
      daily_goal: state.dailyGoal || 40,
      solved_today: state.solvedToday || state.dailyCompleted || 0,
      current_streak: state.streak || 0,
      last_activity_date: localDateString(),
      updated_at: new Date().toISOString(),
    },
  }).catch(() => {});
  return progress;
}

export async function fetchProgressSnapshot(state = {}) {
  const userId = currentUserId(state.userId);
  if (!hasRemoteUser(userId)) return null;
  const result = await rest(`student_progress?user_id=eq.${encodeValue(userId)}&select=*&limit=1`);
  return result.data?.[0] || null;
}

export async function fetchUserNotes(state = {}) {
  const userId = currentUserId(state.userId);
  if (!hasRemoteUser(userId)) return [];
  const result = await rest(`student_notes?user_id=eq.${encodeValue(userId)}&select=*&order=updated_at.desc`);
  return result.data || [];
}

export async function upsertUserNote(state = {}, note = {}) {
  const userId = currentUserId(state.userId);
  if (!hasRemoteUser(userId)) return { ok: false, local: true };
  return rest("student_notes", {
    method: "POST",
    prefer: "resolution=merge-duplicates,return=representation",
    body: {
      id: note.id,
      user_id: userId,
      title: note.title,
      lesson: note.lesson,
      topic: note.topic,
      type: note.type,
      content: note.content,
      tags: note.tags || [],
      is_favorite: Boolean(note.isFavorite),
      created_at: note.createdAt || new Date().toISOString(),
      updated_at: note.updatedAt || new Date().toISOString(),
    },
  });
}

export async function deleteUserNote(state = {}, noteId) {
  const userId = currentUserId(state.userId);
  if (!supabaseReady || !userId || userId.startsWith("demo-") || userId.startsWith("local-")) return { ok: false, local: true };
  return rest(`student_notes?id=eq.${encodeValue(noteId)}&user_id=eq.${encodeValue(userId)}`, {
    method: "DELETE",
    prefer: "return=minimal",
  });
}

export async function recordQuizAttempt(state, result) {
  const token = getAccessToken();
  const serverResult = token ? await fetch("/api/quiz/result", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      grade: state.grade || "8. sınıf",
      topicId: result.topicId || "",
      total: result.total || 0,
      correct: result.correct || 0,
      wrong: result.wrong || 0,
      percent: result.percent || 0,
      xp: result.xp || 0,
      coins: result.coins || 0,
      questionIds: result.questionIds || [],
      topicResults: result.topicResults || [],
    }),
  })
    .then((response) => response.json().catch(() => ({ ok: false })))
    .catch(() => null) : null;
  if (serverResult?.ok) return serverResult;

  let userId = currentUserId(state.userId);
  if (!hasRemoteUser(userId)) {
    const profile = await upsertProfile(state).catch(() => null);
    userId = currentUserId(profile?.data?.[0]?.id || profile?.id || state.userId);
  }
  if (!hasRemoteUser(userId)) return { ok: false, local: true };

  const rpcResult = await rpc("record_quiz_result", {
    p_grade: state.grade || "8. sınıf",
    p_topic_id: result.topicId || "",
    p_total: result.total || 0,
    p_correct: result.correct || 0,
    p_wrong: result.wrong || 0,
    p_percent: result.percent || 0,
    p_earned_xp: result.xp || 0,
    p_earned_coins: result.coins || 0,
    p_question_ids: result.questionIds || [],
    p_topic_results: result.topicResults || [],
  }).catch((error) => {
    console.warn("KonuKazan quiz RPC sync skipped:", error?.message || error);
    return null;
  });
  if (rpcResult?.ok) return rpcResult;
  return rest("quiz_attempts", {
    method: "POST",
    prefer: "return=minimal",
    body: {
      user_id: userId,
      grade: state.grade,
      topic_id: result.topicId,
      total: result.total,
      correct: result.correct,
      wrong: result.wrong,
      percent: result.percent,
      xp: result.xp,
      coins: result.coins,
      question_ids: result.questionIds || [],
      topic_results: result.topicResults || [],
    },
  });
}

export async function recordExamAttempt(state, result) {
  const userId = currentUserId(state.userId);
  if (!hasRemoteUser(userId)) return { ok: false, local: true };
  return rest("exam_attempts", {
    method: "POST",
    prefer: "return=minimal",
    body: {
      user_id: userId,
      grade: state.grade,
      lesson: result.lesson,
      total: result.total,
      correct: result.correct,
      wrong: result.wrong,
      blank: result.blank,
      net: result.net,
      weak_topic: result.weakTopic,
      weak_topic_id: result.weakTopicId,
      topic_scores: result.topicScores || {},
      question_ids: result.questionIds || [],
      exam_id: result.examId || null,
      session_type: result.sessionType || "full",
      status: result.status || "submitted",
      started_at: result.startedAt || null,
      submitted_at: result.submittedAt || null,
      duration_used: result.durationUsed || null,
      score_estimated: result.scoreEstimated || null,
      score_final: result.scoreFinal || null,
      rank_final: result.rankFinal || null,
      total_correct: result.correct,
      total_wrong: result.wrong,
      total_blank: result.blank,
      total_net: result.totalNet || result.net,
    },
  });
}

async function ensureExamRecord(exam, questions = []) {
  const rpcResult = await rpc("ensure_weekly_exam_record", {
    p_exam_id: exam.id,
    p_title: exam.title,
    p_description: exam.description || "",
    p_status: exam.status || "open",
    p_start_at: exam.startAt,
    p_end_at: exam.endAt,
    p_duration_verbal: exam.durationVerbal || 4500,
    p_duration_numeric: exam.durationNumeric || 4800,
    p_total_questions: exam.totalQuestions || questions.length || 90,
    p_question_version: exam.questionVersion || "lgs-weekly-v1",
    p_scoring_version: exam.scoringVersion || "kk-lgs-meb-standard-v2",
    p_question_ids: questions.map((question) => question.id),
  }).catch(() => null);
  if (rpcResult) return rpcResult;
  await rest("exams", {
    method: "POST",
    prefer: "resolution=ignore-duplicates,return=minimal",
    body: {
      id: exam.id,
      title: exam.title,
      description: exam.description,
      type: exam.type || "weekly_lgs",
      status: exam.status || "open",
      start_at: exam.startAt,
      end_at: exam.endAt,
      duration_verbal: exam.durationVerbal || 4500,
      duration_numeric: exam.durationNumeric || 4800,
      total_questions: exam.totalQuestions || questions.length || 90,
      question_version: exam.questionVersion || "lgs-weekly-v1",
      scoring_version: exam.scoringVersion || "kk-lgs-meb-standard-v2",
      question_ids: questions.map((question) => question.id),
    },
  });
  if (questions.length) {
    await rest("exam_questions", {
      method: "POST",
      prefer: "resolution=merge-duplicates,return=minimal",
      body: questions.map((question, index) => ({
        exam_id: exam.id,
        question_id: question.id,
        lesson: question.lesson,
        topic: question.topic,
        order_no: question.examOrder || index + 1,
        session_type: question.sessionType || "full",
      })),
    }).catch(() => {});
  }
}

export async function fetchOfficialExamDefinition(examId) {
  if (!supabaseReady || !examId) return null;
  const result = await rest(`exams?id=eq.${encodeValue(examId)}&select=*&limit=1`).catch(() => ({ data: [] }));
  const row = result.data?.[0];
  if (!row) return null;
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    type: row.type,
    status: row.status,
    startAt: row.start_at,
    endAt: row.end_at,
    durationVerbal: row.duration_verbal,
    durationNumeric: row.duration_numeric,
    totalQuestions: row.total_questions,
    questionVersion: row.question_version,
    scoringVersion: row.scoring_version,
    questionIds: Array.isArray(row.question_ids) ? row.question_ids : [],
  };
}

async function fetchOwnExamAttempt(userId, examId) {
  const result = await rest(`exam_attempts?user_id=eq.${encodeValue(userId)}&exam_id=eq.${encodeValue(examId)}&select=*&limit=1`);
  return result.data?.[0] || null;
}

function resultFromRemoteAttempt(attempt, { exam = {}, questions = [], lessonRows = [], answerRows = [], state = {} } = {}) {
  if (!attempt) return null;
  const questionMap = new Map(questions.map((question) => [question.id, question]));
  const byLesson = (lessonRows || []).map((item) => ({
    lesson: item.lesson,
    label: item.lesson,
    correct: item.correct || 0,
    wrong: item.wrong || 0,
    blank: item.blank || 0,
    net: roundNumber(item.net),
    successRate: item.success_rate || 0,
    total: (item.correct || 0) + (item.wrong || 0) + (item.blank || 0),
    session: questionMap.get(answerRows.find((answer) => answer.lesson === item.lesson)?.question_id)?.sessionType || "full",
  }));
  const wrongQuestions = (answerRows || [])
    .filter((answer) => !answer.is_blank && !answer.is_correct)
    .map((answer) => {
      const question = questionMap.get(answer.question_id) || {};
      return {
        id: `exam-${attempt.exam_id}-${answer.question_id}`,
        questionId: answer.question_id,
        examId: attempt.exam_id,
        examTitle: exam.title || attempt.exam_id,
        grade: attempt.grade || state.grade,
        lesson: answer.lesson || question.lesson,
        topicId: question.topicId || "",
        topic: answer.topic || question.topic || attempt.weak_topic,
        difficulty: question.difficulty,
        question: answer.question_text || question.questionText || "",
        yourAnswer: answer.selected_option || "",
        correctAnswer: answer.correct_option || question.correctAnswer || "",
        explanation: question.explanation,
        learningOutcome: question.learningOutcome || question.kazanim,
        examTip: question.examTip,
        fixed: false,
        createdAt: attempt.submitted_at,
      };
    });
  const answerMap = Object.fromEntries((answerRows || []).map((answer) => [answer.question_id, answer.selected_option || ""]));
  const totalNet = roundNumber(attempt.total_net ?? attempt.net);
  return {
    id: attempt.id,
    attemptId: attempt.id,
    examId: attempt.exam_id,
    examTitle: exam.title || attempt.exam_id,
    sessionType: attempt.session_type || "full",
    sessionLabel: attempt.session_type === "verbal" ? "Sözel Oturum" : attempt.session_type === "numeric" ? "Sayısal Oturum" : "Tam LGS Denemesi",
    status: attempt.status,
    userId: attempt.user_id,
    displayName: state.displayName || state.name || "Öğrenci",
    username: state.username || "",
    startedAt: attempt.started_at,
    submittedAt: attempt.submitted_at,
    durationUsed: attempt.duration_used || 0,
    total: attempt.total || questions.length,
    correct: attempt.total_correct ?? attempt.correct ?? 0,
    wrong: attempt.total_wrong ?? attempt.wrong ?? 0,
    blank: attempt.total_blank ?? attempt.blank ?? 0,
    net: totalNet,
    totalNet,
    scoreEstimated: roundNumber(attempt.score_estimated, 1),
    scoreFinal: attempt.score_final ? roundNumber(attempt.score_final, 1) : null,
    rankFinal: attempt.rank_final || null,
    questionVersion: attempt.question_version || exam.questionVersion,
    scoringVersion: attempt.scoring_version || exam.scoringVersion,
    verbalNet: roundNumber(byLesson.filter((item) => item.session === "verbal").reduce((sum, item) => sum + item.net, 0)),
    numericNet: roundNumber(byLesson.filter((item) => item.session === "numeric").reduce((sum, item) => sum + item.net, 0)),
    strongestLesson: [...byLesson].sort((a, b) => b.net - a.net)[0]?.lesson || "Henüz yok",
    weakestLesson: [...byLesson].sort((a, b) => a.net - b.net)[0]?.lesson || "Henüz yok",
    weakTopic: attempt.weak_topic || "Tekrar",
    weakTopicId: attempt.weak_topic_id || "",
    byLesson,
    topicScores: attempt.topic_scores || {},
    topicResults: Object.values(attempt.topic_scores || {}),
    wrongQuestions,
    questionIds: attempt.question_ids || questions.map((question) => question.id),
    answers: answerMap,
    marked: Object.fromEntries((answerRows || []).filter((answer) => answer.is_marked).map((answer) => [answer.question_id, true])),
    message: "Bu puan MEB LGS standart puan mantığıyla hesaplanır. Final puan ve sıralama sınav kapanınca netleşir.",
  };
}

export async function startOfficialExamAttempt(state, { exam, sessionType = "full", questions = [] }) {
  const userId = currentUserId(state.userId);
  if (!hasRemoteUser(userId)) {
    return { ok: false, local: true, attempt: null };
  }
  await ensureExamRecord(exam, questions);
  const existing = await fetchOwnExamAttempt(userId, exam.id);
  if (existing) return { ok: true, attempt: existing, alreadySubmitted: existing.status === "submitted" };
  try {
    const created = await rest("exam_attempts", {
      method: "POST",
      prefer: "return=representation",
      body: {
        user_id: userId,
        grade: state.grade,
        lesson: "LGS",
        total: questions.length,
        correct: 0,
        wrong: 0,
        blank: questions.length,
        net: 0,
        weak_topic: null,
        weak_topic_id: null,
        topic_scores: {},
        question_ids: questions.map((question) => question.id),
        exam_id: exam.id,
        session_type: sessionType,
        question_version: exam.questionVersion || "lgs-weekly-v1",
        scoring_version: exam.scoringVersion || "kk-lgs-meb-standard-v2",
        status: "started",
        started_at: new Date().toISOString(),
        total_correct: 0,
        total_wrong: 0,
        total_blank: questions.length,
        total_net: 0,
      },
    });
    return { ok: true, attempt: created.data?.[0] || null };
  } catch {
    const retry = await fetchOwnExamAttempt(userId, exam.id);
    return { ok: Boolean(retry), attempt: retry, alreadySubmitted: retry?.status === "submitted" };
  }
}

export async function submitOfficialExamAttempt(state, { exam, result, questions = [] }) {
  const userId = currentUserId(state.userId);
  if (!hasRemoteUser(userId)) return { ok: false, local: true, result };
  await ensureExamRecord(exam, questions);
  const attempt = result.attemptId ? (await rest(`exam_attempts?id=eq.${encodeValue(result.attemptId)}&user_id=eq.${encodeValue(userId)}&select=*&limit=1`)).data?.[0] : await fetchOwnExamAttempt(userId, exam.id);
  if (!attempt) throw new Error("Bu sınav için başlatılmış attempt bulunamadı.");
  if (attempt.status === "submitted") {
    const saved = await fetchOfficialExamResult(state, { exam, questions });
    return { ok: true, alreadySubmitted: true, result: saved?.result || result };
  }
  const answerRows = questions.map((question) => {
    const selected = result.answers?.[question.id] || "";
    return {
      attempt_id: attempt.id,
      question_id: question.id,
      selected_option: selected || null,
      correct_option: question.correctAnswer || null,
      is_correct: Boolean(selected && selected === question.correctAnswer),
      is_blank: !selected,
      is_marked: Boolean(result.marked?.[question.id]),
      lesson: question.lesson,
      topic: question.topic,
      question_text: question.questionText,
    };
  });
  await rest("exam_answers", {
    method: "POST",
    prefer: "resolution=merge-duplicates,return=minimal",
    body: answerRows,
  });
  await rest("exam_results_by_lesson", {
    method: "POST",
    prefer: "resolution=merge-duplicates,return=minimal",
    body: (result.byLesson || []).map((lesson) => ({
      attempt_id: attempt.id,
      lesson: lesson.lesson,
      correct: lesson.correct,
      wrong: lesson.wrong,
      blank: lesson.blank,
      net: lesson.net,
      success_rate: lesson.successRate || 0,
    })),
  });
  const submittedAt = result.submittedAt || new Date().toISOString();
  await rest(`exam_attempts?id=eq.${encodeValue(attempt.id)}&user_id=eq.${encodeValue(userId)}`, {
    method: "PATCH",
    prefer: "return=minimal",
    body: {
      status: "submitted",
      submitted_at: submittedAt,
      duration_used: result.durationUsed || Math.max(0, Math.round((new Date(submittedAt).getTime() - new Date(attempt.started_at).getTime()) / 1000)),
      score_estimated: result.scoreEstimated,
      score_final: result.scoreFinal,
      rank_final: result.rankFinal,
      question_version: exam.questionVersion || result.questionVersion || "lgs-weekly-v1",
      scoring_version: exam.scoringVersion || result.scoringVersion || "kk-lgs-meb-standard-v2",
      total_correct: result.correct,
      total_wrong: result.wrong,
      total_blank: result.blank,
      total_net: result.totalNet || result.net,
      correct: result.correct,
      wrong: result.wrong,
      blank: result.blank,
      net: result.totalNet || result.net,
      weak_topic: result.weakTopic,
      weak_topic_id: result.weakTopicId,
      topic_scores: result.topicScores || {},
      question_ids: result.questionIds || questions.map((question) => question.id),
    },
  });
  await rest("exam_rankings", {
    method: "POST",
    prefer: "resolution=merge-duplicates,return=minimal",
    body: {
      exam_id: exam.id,
      user_id: userId,
      attempt_id: attempt.id,
      display_name: state.displayName || state.name || "Öğrenci",
      username: state.username || "",
      avatar_url: state.profileImage || null,
      final_score: result.scoreFinal || result.scoreEstimated || 0,
      total_net: result.totalNet || result.net || 0,
      duration_used: result.durationUsed || 0,
      rank: 1,
    },
  }).catch(() => {});
  const rankingRows = await finalizeOfficialExamRankings(exam.id, state).catch(() => []);
  const saved = await fetchOfficialExamResult(state, { exam, questions });
  const savedResult = saved?.result || { ...result, attemptId: attempt.id, id: attempt.id, submittedAt };
  const currentRank = rankingRows.find((row) => row.isCurrentUser);
  if (currentRank) {
    savedResult.rankFinal = currentRank.rank;
  }
  return { ok: true, result: savedResult, leaderboard: rankingRows };
}

export async function fetchOfficialExamResult(state, { exam, questions = [] }) {
  const userId = currentUserId(state.userId);
  if (!hasRemoteUser(userId)) return { ok: false, local: true, result: null, attempt: null };
  const attempt = await fetchOwnExamAttempt(userId, exam.id);
  if (!attempt) return { ok: true, result: null, attempt: null };
  const [lessonResult, answerResult] = await Promise.all([
    rest(`exam_results_by_lesson?attempt_id=eq.${encodeValue(attempt.id)}&select=*`).catch(() => ({ data: [] })),
    rest(`exam_answers?attempt_id=eq.${encodeValue(attempt.id)}&select=*`).catch(() => ({ data: [] })),
  ]);
  const result = attempt.status === "submitted"
    ? resultFromRemoteAttempt(attempt, { exam, questions, lessonRows: lessonResult.data || [], answerRows: answerResult.data || [], state })
    : null;
  return { ok: true, result, attempt };
}

export async function fetchOfficialExamLeaderboard(examId, state = {}) {
  if (!supabaseReady) return [];
  const result = await rest(`exam_rankings?exam_id=eq.${encodeValue(examId)}&select=*&order=final_score.desc,total_net.desc,duration_used.asc`).catch(() => ({ data: [] }));
  const userId = currentUserId(state.userId);
  return (result.data || [])
    .sort((a, b) => Number(b.final_score || 0) - Number(a.final_score || 0) || Number(b.total_net || 0) - Number(a.total_net || 0) || Number(a.duration_used || 0) - Number(b.duration_used || 0))
    .map((row, index) => normalizeRankingRow({ ...row, rank: row.rank || index + 1 }, userId));
}

export async function finalizeOfficialExamRankings(examId, state = {}) {
  if (!supabaseReady) return [];
  const userId = currentUserId(state.userId);
  const rows = await rpc("finalize_exam_rankings", { p_exam_id: examId }).catch(() => null);
  if (!Array.isArray(rows)) return fetchOfficialExamLeaderboard(examId, state);
  return rows.map((row) => normalizeRankingRow(row, userId));
}

export async function fetchUserExamResults(state, limit = 10) {
  const userId = currentUserId(state.userId);
  if (!hasRemoteUser(userId)) return [];
  const attempts = await rest(`exam_attempts?user_id=eq.${encodeValue(userId)}&status=eq.submitted&select=*&order=submitted_at.desc&limit=${limit}`).catch(() => ({ data: [] }));
  const rows = attempts.data || [];
  const lessonBatches = await Promise.all(rows.map((attempt) => rest(`exam_results_by_lesson?attempt_id=eq.${encodeValue(attempt.id)}&select=*`).catch(() => ({ data: [] }))));
  return rows.map((attempt, index) => resultFromRemoteAttempt(attempt, { state, lessonRows: lessonBatches[index]?.data || [] }));
}

export async function fetchUserWrongAnswers(state, limit = 80) {
  const userId = currentUserId(state.userId);
  if (!hasRemoteUser(userId)) return [];
  const result = await rest(`wrong_answers?user_id=eq.${encodeValue(userId)}&fixed=eq.false&select=*&order=created_at.desc&limit=${limit}`).catch(() => ({ data: [] }));
  return (result.data || []).map((wrong) => ({
    id: wrong.id,
    questionId: wrong.question_id,
    grade: wrong.grade,
    lesson: wrong.lesson,
    topicId: wrong.topic_id,
    topic: wrong.topic,
    difficulty: wrong.difficulty,
    question: wrong.question_text,
    yourAnswer: wrong.selected_answer,
    correctAnswer: wrong.correct_answer,
    explanation: wrong.explanation,
    learningOutcome: wrong.learning_outcome,
    fixed: Boolean(wrong.fixed),
    source: "backend",
  }));
}

export async function recordWrongAnswer(state, wrong) {
  const userId = currentUserId(state.userId);
  if (!hasRemoteUser(userId)) return { ok: false, local: true };
  return rest("wrong_answers", {
    method: "POST",
    prefer: "return=minimal",
    body: {
      user_id: userId,
      question_id: wrong.questionId,
      grade: wrong.grade,
      lesson: wrong.lesson,
      topic_id: wrong.topicId,
      topic: wrong.topic,
      difficulty: wrong.difficulty,
      question_text: wrong.question,
      selected_answer: wrong.yourAnswer,
      correct_answer: wrong.correctAnswer,
      explanation: wrong.explanation,
      learning_outcome: wrong.learningOutcome,
      fixed: wrong.fixed,
    },
  });
}

export async function markWrongAnswerFixed(state, wrong) {
  const userId = currentUserId(state.userId);
  if (!hasRemoteUser(userId) || !wrong?.questionId) return { ok: false, local: true };
  return rest(`wrong_answers?user_id=eq.${encodeValue(userId)}&question_id=eq.${encodeValue(wrong.questionId)}`, {
    method: "PATCH",
    prefer: "return=minimal",
    body: {
      fixed: true,
      fixed_at: new Date().toISOString(),
    },
  });
}

export async function submitTeacherVerification(state, verification) {
  const userId = currentUserId(state.userId);
  if (!hasRemoteUser(userId)) return { ok: false, local: true };
  return rest("teacher_verifications", {
    method: "POST",
    prefer: "resolution=merge-duplicates,return=minimal",
    body: {
      user_id: userId,
      school_name: verification.schoolName,
      branch: verification.branch,
      document_type: verification.documentType,
      document_note: verification.documentNote,
      status: verification.status || "pending",
      submitted_at: new Date(verification.submittedAt || Date.now()).toISOString(),
    },
  });
}

export async function uploadProfilePhoto(state, file) {
  const userId = currentUserId(state.userId);
  if (!hasRemoteUser(userId)) {
    throw new Error("Profil fotoğrafı uzak depolamaya yüklenemedi.");
  }
  const path = `${userId}/profile.webp`;
  const token = getAccessToken();
  const response = await fetch(`${SUPABASE_URL}/storage/v1/object/avatars/${path}`, {
    method: "POST",
    headers: {
      apikey: SUPABASE_ANON_KEY,
      Authorization: token ? `Bearer ${token}` : `Bearer ${SUPABASE_ANON_KEY}`,
      "Content-Type": file.type || "image/webp",
      "x-upsert": "true",
    },
    body: file,
  });
  if (!response.ok) {
    const payload = await response.json().catch(() => ({}));
    throw new Error(payload.message || "Profil fotoğrafı yüklenemedi");
  }
  const publicUrl = `${SUPABASE_URL}/storage/v1/object/public/avatars/${path}?v=${Date.now()}`;
  await updateProfileFields(state, { profileImage: publicUrl });
  return { ok: true, publicUrl };
}
