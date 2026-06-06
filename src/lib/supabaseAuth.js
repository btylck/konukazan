import { createClient } from "@supabase/supabase-js";
import { demoAdminUser, isDemoAdminCredentials } from "../config/demoAdmin";

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;
const SESSION_KEY = "konukazan-supabase-session";
const LOCAL_SESSION_KEY = "konukazan-local-session";
const LOCAL_USERS_KEY = "konukazan-local-users";
const DEMO_SESSION_KEY = "konukazan-demo-session";
const CLERK_SESSION_KEY = "konukazan-clerk-session";
const GAME_STATE_KEY = "konukazan-state-v2";
const REMEMBER_KEY = "konukazan-remember-session";
const LOCAL_AUTH_ONLY = import.meta.env.VITE_LOCAL_AUTH_ONLY === "true";
const CLERK_PUBLISHABLE_KEY = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY;

let clerkSessionCache = null;

function safeRole(value) {
  const role = String(value || "").trim().toLowerCase();
  return ["student", "teacher", "parent", "institution", "editor", "admin"].includes(role) ? role : "student";
}

export const supabaseReady = !LOCAL_AUTH_ONLY && Boolean(
    SUPABASE_URL &&
    SUPABASE_ANON_KEY &&
    !SUPABASE_URL.includes("YOUR_PROJECT_ID") &&
    !SUPABASE_ANON_KEY.includes("YOUR_SUPABASE_ANON_KEY"),
);

export const supabase = supabaseReady
  ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      auth: {
        autoRefreshToken: true,
        detectSessionInUrl: true,
        persistSession: true,
      },
    })
  : null;

export const clerkAuthReady = Boolean(
  CLERK_PUBLISHABLE_KEY &&
  !String(CLERK_PUBLISHABLE_KEY).includes("YOUR_") &&
  !String(CLERK_PUBLISHABLE_KEY).includes("pk_test_REPLACE"),
);

function clerkEmail(user) {
  return user?.primaryEmailAddress?.emailAddress || user?.emailAddresses?.[0]?.emailAddress || user?.email || "";
}

function mapClerkUser(user) {
  if (!user?.id) return null;
  const email = clerkEmail(user);
  const firstName = user.firstName || "";
  const lastName = user.lastName || "";
  const fullName = user.fullName || `${firstName} ${lastName}`.trim() || email.split("@")[0] || "KonuKazan Ogrencisi";
  const role = safeRole(user.publicMetadata?.role || user.unsafeMetadata?.role);
  return {
    id: user.id,
    email,
    user_metadata: {
      name: fullName,
      full_name: fullName,
      firstName,
      first_name: firstName,
      lastName,
      last_name: lastName,
      username: user.username || email.split("@")[0] || "",
      avatar_url: user.imageUrl || "",
      picture: user.imageUrl || "",
      role,
    },
    app_metadata: { provider: "clerk" },
  };
}

function readClerkSession() {
  if (clerkSessionCache) return clerkSessionCache;
  try {
    const stored = JSON.parse(localStorage.getItem(CLERK_SESSION_KEY) || "null");
    if (stored?.session?.clerk) {
      clerkSessionCache = stored.session;
      return clerkSessionCache;
    }
  } catch {
    return null;
  }
  return null;
}

export function setClerkAuthSession({ user, token }) {
  const mappedUser = mapClerkUser(user);
  if (!mappedUser || !token) return null;
  const existingSession = readClerkSession();
  const session = {
    access_token: token,
    token_type: "bearer",
    profileId: existingSession?.profileId || existingSession?.profile_id || mappedUser.profileId || mappedUser.profile_id || "",
    profile_id: existingSession?.profile_id || existingSession?.profileId || mappedUser.profile_id || mappedUser.profileId || "",
    user: {
      ...mappedUser,
      profileId: existingSession?.profileId || existingSession?.profile_id || mappedUser.profileId || mappedUser.profile_id || "",
      profile_id: existingSession?.profile_id || existingSession?.profileId || mappedUser.profile_id || mappedUser.profileId || "",
    },
    clerk: true,
    created_at: new Date().toISOString(),
  };
  clerkSessionCache = session;
  localStorage.setItem(CLERK_SESSION_KEY, JSON.stringify({ session, user: mappedUser }));
  localStorage.removeItem(SESSION_KEY);
  localStorage.removeItem(LOCAL_SESSION_KEY);
  sessionStorage.removeItem(LOCAL_SESSION_KEY);
  localStorage.removeItem(DEMO_SESSION_KEY);
  window.dispatchEvent(new CustomEvent("konukazan:auth-session", { detail: { provider: "clerk" } }));
  return session;
}

export function setClerkProfileSession(profile = {}) {
  const profileId = profile.id || profile.profile_id || profile.profileId || "";
  if (!profileId) return null;
  const session = readClerkSession();
  if (!session?.clerk) return null;
  const nextSession = {
    ...session,
    profileId,
    profile_id: profileId,
    user: {
      ...(session.user || {}),
      profileId,
      profile_id: profileId,
    },
  };
  clerkSessionCache = nextSession;
  localStorage.setItem(CLERK_SESSION_KEY, JSON.stringify({ session: nextSession, user: nextSession.user }));
  window.dispatchEvent(new CustomEvent("konukazan:auth-session", { detail: { provider: "clerk", profileId } }));
  return nextSession;
}

export function clearClerkAuthSession() {
  clerkSessionCache = null;
  localStorage.removeItem(CLERK_SESSION_KEY);
}

export function isClerkSession(session = getStoredSession()) {
  return Boolean(session?.clerk);
}

function getSupabaseStorageSession() {
  try {
    for (let index = 0; index < localStorage.length; index += 1) {
      const key = localStorage.key(index);
      if (!key?.startsWith("sb-") || !key.endsWith("-auth-token")) continue;
      const value = JSON.parse(localStorage.getItem(key) || "null");
      if (value?.access_token || value?.currentSession?.access_token) return value.currentSession || value;
    }
  } catch {
    return null;
  }
  return null;
}

function persistSession(session) {
  if (session?.access_token) localStorage.setItem(SESSION_KEY, JSON.stringify({ session, user: session.user }));
}

function readLocalUsers() {
  try {
    return JSON.parse(localStorage.getItem(LOCAL_USERS_KEY) || "{}");
  } catch {
    return {};
  }
}

function writeLocalUsers(users) {
  localStorage.setItem(LOCAL_USERS_KEY, JSON.stringify(users));
}

function normalizeEmail(email = "") {
  return String(email).trim().toLocaleLowerCase("tr");
}

export function isLocalUsernameTaken(username, currentUserId = "") {
  const normalized = String(username || "").trim().toLocaleLowerCase("tr");
  if (!normalized) return false;
  const users = readLocalUsers();
  return Object.values(users).some((record) => {
    const user = record?.user;
    if (!user || user.id === currentUserId) return false;
    return String(user.user_metadata?.username || "").toLocaleLowerCase("tr") === normalized;
  });
}

export function updateLocalUserMetadata(userId, metadata = {}) {
  if (!userId?.startsWith("local-")) return;
  const users = readLocalUsers();
  const nextEntries = Object.entries(users).map(([email, record]) => {
    if (record?.user?.id !== userId) return [email, record];
    const nextUser = {
      ...record.user,
      email: metadata.email || record.user.email,
      user_metadata: {
        ...(record.user.user_metadata || {}),
        ...metadata,
      },
    };
    return [email, { ...record, user: nextUser }];
  });
  writeLocalUsers(Object.fromEntries(nextEntries));
  const session = getLocalAuthSession();
  if (session?.user?.id === userId) {
    persistLocalSession({ ...session.user, user_metadata: { ...(session.user.user_metadata || {}), ...metadata } }, true);
  }
}

function makeLocalUser(payload) {
  const email = normalizeEmail(payload.email);
  const firstName = payload.firstName || "Konu";
  const lastName = payload.lastName || "Kazan";
  const name = payload.name || `${firstName} ${lastName}`.trim();
  const safeId = btoa(unescape(encodeURIComponent(email))).replace(/=+$/g, "").replace(/[^a-zA-Z0-9]/g, "").slice(0, 24);
  return {
    id: `local-${safeId}`,
    email,
    user_metadata: {
      name,
      full_name: name,
      firstName,
      first_name: firstName,
      lastName,
      last_name: lastName,
      username: payload.username,
      grade: payload.grade,
      goal: payload.goal,
      role: "student",
      gender: payload.gender || "male",
    },
    app_metadata: { provider: "local" },
  };
}

async function passwordDigest(password, salt) {
  const source = `${salt}:${password}`;
  const bytes = new TextEncoder().encode(source);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest)).map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

function persistLocalSession(user, remember = true) {
  const session = {
    access_token: `local-${crypto.randomUUID?.() || Date.now()}`,
    token_type: "local",
    user,
    local: true,
    created_at: new Date().toISOString(),
  };
  const payload = JSON.stringify({ session, user });
  localStorage.removeItem(LOCAL_SESSION_KEY);
  sessionStorage.removeItem(LOCAL_SESSION_KEY);
  (remember ? localStorage : sessionStorage).setItem(LOCAL_SESSION_KEY, payload);
  localStorage.setItem(REMEMBER_KEY, remember ? "1" : "0");
  localStorage.removeItem(DEMO_SESSION_KEY);
  return session;
}

export function getStoredSession() {
  try {
    const clerkSession = readClerkSession();
    if (clerkSession) return clerkSession;
    const local = JSON.parse(localStorage.getItem(LOCAL_SESSION_KEY) || sessionStorage.getItem(LOCAL_SESSION_KEY) || "null");
    if (local?.session) return local.session;
    const stored = JSON.parse(localStorage.getItem(SESSION_KEY) || "null");
    return stored?.session || stored || getSupabaseStorageSession();
  } catch {
    return getSupabaseStorageSession();
  }
}

export function getLocalAuthSession() {
  try {
    return JSON.parse(localStorage.getItem(LOCAL_SESSION_KEY) || sessionStorage.getItem(LOCAL_SESSION_KEY) || "null")?.session || null;
  } catch {
    return null;
  }
}

export function getAccessToken() {
  if (!supabaseReady) return null;
  const session = getStoredSession();
  if (session?.local) return null;
  return session?.access_token || null;
}

export function hasAuthSession() {
  return Boolean(getAccessToken() || readClerkSession() || getLocalAuthSession() || localStorage.getItem(DEMO_SESSION_KEY) === "1");
}

export function startDemoSession() {
  localStorage.setItem(DEMO_SESSION_KEY, "1");
  localStorage.setItem(REMEMBER_KEY, "1");
  try {
    const state = JSON.parse(localStorage.getItem(GAME_STATE_KEY) || "{}");
    localStorage.setItem(GAME_STATE_KEY, JSON.stringify({ ...state, coins: 100, demoCoinGrantVersion: 2 }));
  } catch {
    localStorage.setItem(GAME_STATE_KEY, JSON.stringify({ coins: 100, demoCoinGrantVersion: 2 }));
  }
}

export function getAuthUser(payload) {
  return payload?.user || payload?.session?.user || payload?.data?.user || payload;
}

function requireSupabase() {
  if (!supabaseReady || !supabase) {
    throw new Error("Bu giriş yöntemi şu anda kapalı. E-posta ile yerel hesap kullan.");
  }
  return supabase;
}

function authError(error, fallback = "Giriş yapılamadı. Bilgileri kontrol et.") {
  if (!error) return fallback;
  const message = String(error.message || error);
  if (message.includes("Invalid login credentials")) return "E-posta veya şifre hatalı.";
  if (message.includes("User already registered") || message.includes("already registered")) return "Bu e-posta zaten kayıtlı.";
  if (message.includes("Email not confirmed")) return "E-posta adresini onayladıktan sonra giriş yapabilirsin.";
  if (message.includes("Password should be at least")) return "Şifre en az 8 karakter olmalı.";
  return message || fallback;
}

export async function initializeAuthSession() {
  if (!supabase) return getLocalAuthSession();
  const { data, error } = await supabase.auth.getSession();
  if (error) throw new Error(authError(error, "Oturum kontrol edilemedi."));
  persistSession(data.session);
  return data.session || getLocalAuthSession();
}

export function onAuthChange(callback) {
  if (!supabase) return () => {};
  const { data } = supabase.auth.onAuthStateChange((_event, session) => {
    if (session) persistSession(session);
    else localStorage.removeItem(SESSION_KEY);
    callback?.(session);
  });
  return () => data.subscription.unsubscribe();
}

export async function signUpWithEmail({ email, password, name, firstName, lastName, username, grade, goal, gender }) {
  if (!supabaseReady || !supabase) {
    const normalizedEmail = normalizeEmail(email);
    const users = readLocalUsers();
    if (users[normalizedEmail]) throw new Error("Bu e-posta zaten kayıtlı.");
    const usernameTaken = Object.values(users).some((item) => item.user?.user_metadata?.username === username);
    if (usernameTaken) throw new Error("Bu kullanıcı adı alınmış. Lütfen farklı bir ad seç.");
    const salt = crypto.randomUUID?.() || String(Date.now());
    const passwordHash = await passwordDigest(password, salt);
    const user = makeLocalUser({ email: normalizedEmail, name, firstName, lastName, username, grade, goal, gender });
    users[normalizedEmail] = { user, passwordHash, salt, createdAt: new Date().toISOString() };
    writeLocalUsers(users);
    const session = persistLocalSession(user, true);
    return { user, session };
  }

  const client = requireSupabase();
  const { data, error } = await client.auth.signUp({
    email,
    password,
    options: {
      data: { name, firstName, first_name: firstName, lastName, last_name: lastName, username, grade, goal, role: "student", gender },
      emailRedirectTo: `${window.location.origin}/login`,
    },
  });
  if (error) throw new Error(authError(error, "Kayıt oluşturulamadı."));
  persistSession(data.session);
  return data;
}

export async function signInWithEmail({ email, password, remember = true }) {
  if (!supabaseReady || !supabase) {
    if (isDemoAdminCredentials(email, password)) {
      const user = demoAdminUser();
      const session = persistLocalSession(user, true);
      return { user, session };
    }

    const normalizedEmail = normalizeEmail(email);
    const users = readLocalUsers();
    const record = users[normalizedEmail];
    if (!record) throw new Error("E-posta veya şifre hatalı.");
    const passwordHash = await passwordDigest(password, record.salt);
    if (passwordHash !== record.passwordHash) throw new Error("E-posta veya şifre hatalı.");
    const session = persistLocalSession(record.user, remember);
    return { user: record.user, session };
  }

  const client = requireSupabase();
  localStorage.setItem(REMEMBER_KEY, remember ? "1" : "0");
  const { data, error } = await client.auth.signInWithPassword({ email, password });
  if (error) throw new Error(authError(error));
  persistSession(data.session);
  return data;
}

export async function signInWithGoogle() {
  const client = requireSupabase();
  localStorage.setItem(REMEMBER_KEY, "1");
  const { data, error } = await client.auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo: `${window.location.origin}/app/dashboard`,
      queryParams: {
        access_type: "offline",
        prompt: "consent",
      },
    },
  });
  if (error) throw new Error(authError(error, "Google ile giriş başarısız oldu."));
  return data;
}

export async function sendPasswordResetEmail(email) {
  if (!supabaseReady || !supabase) {
    const users = readLocalUsers();
    if (!users[normalizeEmail(email)]) throw new Error("Bu e-posta ile kayıtlı yerel hesap bulunamadı.");
    return { ok: true, local: true };
  }
  const client = requireSupabase();
  const { error } = await client.auth.resetPasswordForEmail(email, {
    redirectTo: `${window.location.origin}/login`,
  });
  if (error) throw new Error(authError(error, "Şifre sıfırlama bağlantısı gönderilemedi."));
  return { ok: true };
}

export async function clearAuthSession() {
  if (supabase) await supabase.auth.signOut().catch(() => {});
  clearClerkAuthSession();
  localStorage.removeItem(SESSION_KEY);
  localStorage.removeItem(LOCAL_SESSION_KEY);
  sessionStorage.removeItem(LOCAL_SESSION_KEY);
  localStorage.removeItem(DEMO_SESSION_KEY);
  localStorage.removeItem(REMEMBER_KEY);
  window.dispatchEvent(new CustomEvent("konukazan:logout"));
}

export { CLERK_PUBLISHABLE_KEY, SUPABASE_URL, SUPABASE_ANON_KEY };
