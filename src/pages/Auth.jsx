import { Eye, EyeOff, ShieldCheck, Sparkles } from "lucide-react";
import { SignIn, SignUp, useAuth } from "@clerk/clerk-react";
import { useEffect, useMemo, useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { PrimaryButton } from "../components/ui/Buttons";
import { Logo } from "../components/ui/Logo";
import { normalizeRoleForBtylck } from "../config/adminAccess";
import { brandConfig } from "../config/brand";
import {
  getAuthUser,
  hasAuthSession,
  initializeAuthSession,
  sendPasswordResetEmail,
  signInWithEmail,
  signUpWithEmail,
} from "../lib/supabaseAuth";
import { clerkAuthReady } from "../lib/supabaseAuth";
import { normalizeUsername, validateSafeName, validateUsername } from "../utils/profileValidation";

function profileError(error) {
  const message = String(error?.message || "");
  if (message.includes("kullanıcı adı") || message.includes("kullanici adi")) return message;
  if (message.includes("e-posta") || message.includes("E-posta")) return message;
  if (message.includes("Invalid email")) return "E-posta adresi geçersiz.";
  return message || "Giriş yapılamadı. Bilgileri kontrol et.";
}

function validatePassword(password, confirmPassword, register) {
  if (!password) return "Şifre boş bırakılamaz.";
  if (password.length < 8) return "Şifre en az 8 karakter olmalı.";
  if (register && (!/[a-zA-ZğüşöçıİĞÜŞÖÇ]/.test(password) || !/\d/.test(password))) {
    return "Şifre en az bir harf ve bir rakam içermeli.";
  }
  if (register && password !== confirmPassword) return "Şifreler eşleşmiyor.";
  return "";
}

export function Auth({ game }) {
  const navigate = useNavigate();
  const location = useLocation();
  const mode = location.pathname.includes("forgot-password") ? "forgot" : location.pathname.includes("register") || location.pathname.includes("sign-up") ? "register" : "login";
  const register = mode === "register";
  const forgot = mode === "forgot";
  const [form, setForm] = useState({
    firstName: game.state.firstName || brandConfig.defaultFirstName,
    lastName: game.state.lastName || brandConfig.defaultLastName,
    username: game.state.username || brandConfig.defaultUsername,
    email: "",
    password: "",
    confirmPassword: "",
    remember: true,
    grade: game.state.grade,
    goal: game.state.goal,
    gender: game.state.gender || "male",
  });
  const [status, setStatus] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [checkingSession, setCheckingSession] = useState(true);

  const title = useMemo(() => {
    if (forgot) return "Şifreni yenile";
    if (register) return "Hesabını oluştur";
    return "Tekrar hoş geldin";
  }, [forgot, register]);

  useEffect(() => {
    let active = true;
    initializeAuthSession()
      .catch(() => null)
      .finally(() => {
        if (active) setCheckingSession(false);
      });
    return () => {
      active = false;
    };
  }, []);

  if (clerkAuthReady) return <ClerkAuthPage game={game} mode={mode} />;

  if (!checkingSession && hasAuthSession() && !forgot) {
    return <Navigate to={game.state.profileCompleted ? "/app/dashboard" : "/profile-complete"} replace />;
  }

  async function createProfileFromUser(user, payload = {}) {
    const metadata = user?.user_metadata || {};
    const provider = user?.app_metadata?.provider || (String(user?.id || "").startsWith("local-") ? "local" : "email");
    const emailName = (user?.email || payload.email || "ogrenci").split("@")[0].replace(/[^a-zA-Z0-9_]/g, "").slice(0, 10);
    const username = normalizeUsername(metadata.username || payload.username || emailName || brandConfig.defaultUsername);
    const firstName = metadata.firstName || metadata.first_name || payload.firstName || brandConfig.defaultFirstName;
    const lastName = metadata.lastName || metadata.last_name || payload.lastName || brandConfig.defaultLastName;
    const gender = metadata.gender || payload.gender || form.gender || "male";
    const profileCompleted = Boolean(metadata.profileCompleted || metadata.profile_completed || game.state.profileCompleted);
    game.saveProfile({
      userId: user?.id || game.state.userId,
      firstName: String(firstName).slice(0, 10),
      lastName: String(lastName).slice(0, 10),
      username: String(username).slice(0, 10),
      name: metadata.name || metadata.full_name || payload.name || `${firstName} ${lastName}`.trim() || brandConfig.defaultStudentName,
      grade: metadata.grade || payload.grade || form.grade,
      goal: metadata.goal || payload.goal || form.goal,
      city: metadata.city || payload.city || game.state.city || "",
      district: metadata.district || payload.district || game.state.district || "",
      role: user?.id === "demo-admin" && import.meta.env.DEV ? "admin" : normalizeRoleForBtylck(metadata.role || payload.role, { email: user?.email || payload.email, username }),
      email: user?.email || payload.email,
      profileImage: game.state.profileImage || "",
      avatarStyle: game.state.profileImage ? "photo" : "default",
      profileCompleted,
      displayName: metadata.displayName || metadata.display_name || metadata.name || metadata.full_name || "",
      selectedTheme: "gunduz",
      theme: "light",
      authProvider: provider,
      gender,
    });
  }

  async function submit(event) {
    event.preventDefault();
    setStatus("");

    if (forgot) {
      if (!form.email.includes("@")) {
        setStatus("E-posta adresi geçersiz.");
        return;
      }
      setLoading(true);
      try {
        await sendPasswordResetEmail(form.email);
        setStatus("Yerel hesap bulundu. Güvenlik için yeni şifre oluşturmak istersen yeni hesap açabilirsin.");
      } catch (error) {
        setStatus(profileError(error));
      } finally {
        setLoading(false);
      }
      return;
    }

    const username = normalizeUsername(form.username);
    if (register) {
      const validation =
        validateSafeName(form.firstName, "Ad") ||
        validateSafeName(form.lastName, "İsim") ||
        validateUsername(username) ||
        validatePassword(form.password, form.confirmPassword, true);
      if (validation) {
        setStatus(validation);
        return;
      }
    } else {
      const validation = validatePassword(form.password, form.password, false);
      if (validation) {
        setStatus(validation);
        return;
      }
    }

    setLoading(true);
    try {
      const payload = { ...form, username, role: "student", name: `${form.firstName.trim()} ${form.lastName.trim()}`.trim() };
      const response = register ? await signUpWithEmail(payload) : await signInWithEmail(payload);
      const user = getAuthUser(response);
      await createProfileFromUser(user, payload);
      const completed = Boolean(user?.user_metadata?.profileCompleted || user?.user_metadata?.profile_completed || user?.id === "demo-admin");
      navigate(completed ? "/app/dashboard" : "/profile-complete", { replace: true });
    } catch (error) {
      setStatus(profileError(error));
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="grid min-h-dvh place-items-center overflow-x-hidden bg-gradient-to-br from-indigo-50 via-white to-violet-50 px-4 py-10 text-slate-900">
      <section className="grid w-full max-w-[calc(100vw-2rem)] gap-5 lg:max-w-5xl lg:grid-cols-[1fr_430px] lg:items-center">
        <div className="relative hidden overflow-hidden rounded-[2.4rem] bg-gradient-to-br from-indigo-600 via-violet-600 to-fuchsia-600 p-8 text-white shadow-2xl shadow-indigo-950/25 lg:block">
          <div className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-white/15 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-20 -left-10 h-56 w-56 rounded-full bg-fuchsia-300/25 blur-3xl" />
          <div className="relative inline-flex rounded-full border border-white/20 bg-white/14 px-4 py-2 text-sm font-black backdrop-blur">
            Yerel KonuKazan hesabı
          </div>
          <h1 className="relative mt-6 text-5xl font-black leading-tight">Konularını öğren, ilerlemeni bu cihazda güvenle sakla.</h1>
          <p className="relative mt-4 max-w-xl font-bold leading-7 text-white/82">
            Ek kurulum gerekmez. E-posta ve şifreyle gerçek bir yerel hesap oluşturulur; profil, XP, coin, kalp ve tema bilgilerin tarayıcıda kalıcı tutulur.
          </p>
          <div className="relative mt-6 grid gap-3">
            {[
              "Kurulum yapmadan kayıt ve giriş çalışır.",
              "İlerlemen, XP ve serin hesabına kaydedilir.",
              "Sayfa yenilense bile yerel oturum korunur.",
            ].map((item) => (
              <div key={item} className="flex items-center gap-3 rounded-3xl border border-white/16 bg-white/14 p-4 font-black backdrop-blur">
                <ShieldCheck size={20} /> {item}
              </div>
            ))}
          </div>
        </div>

        <form onSubmit={submit} className="kk-auth-card min-w-0 w-full rounded-[2rem] border border-white/80 bg-white/92 p-5 shadow-2xl shadow-indigo-950/10 backdrop-blur-2xl sm:p-6">
          <div className="kk-auth-card-header flex items-center justify-between gap-3">
            <Logo />
            <Link to="/blog" className="rounded-2xl border border-slate-100 bg-slate-50 px-4 py-2 text-sm font-black text-indigo-600 shadow-sm transition hover:-translate-y-0.5 hover:border-indigo-100">
              Blog
            </Link>
          </div>
          <h1 className="mt-8 text-3xl font-black">{title}</h1>
          <p className="mt-2 font-semibold text-slate-500">
            {forgot ? "E-posta adresindeki yerel hesabı kontrol edelim." : register ? "Birkaç bilgiyle hesabını oluştur." : "Serini korumak için giriş yap."}
          </p>

          <p className="mt-5 flex items-center gap-2 rounded-2xl bg-indigo-50 p-3 text-sm font-black text-indigo-800">
            <Sparkles size={17} /> Yerel hesap sistemi aktif. Kurulum yapmadan bu cihazda kalıcı çalışır.
          </p>

          <div className="mt-6 space-y-3">
            {register ? (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <input value={form.firstName} maxLength={10} onChange={(event) => setForm({ ...form, firstName: event.target.value })} className="w-full rounded-2xl border-2 border-slate-100 bg-white p-4 font-bold text-slate-900 outline-indigo-400 placeholder:text-slate-400" placeholder="Ad" />
                <input value={form.lastName} maxLength={10} onChange={(event) => setForm({ ...form, lastName: event.target.value })} className="w-full rounded-2xl border-2 border-slate-100 bg-white p-4 font-bold text-slate-900 outline-indigo-400 placeholder:text-slate-400" placeholder="İsim" />
                <input value={form.username} maxLength={10} onChange={(event) => setForm({ ...form, username: event.target.value })} className="w-full rounded-2xl border-2 border-slate-100 bg-white p-4 font-bold text-slate-900 outline-indigo-400 placeholder:text-slate-400 sm:col-span-2" placeholder="Kullanıcı adı" />
              </div>
            ) : null}

            <input value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} className="w-full rounded-2xl border-2 border-slate-100 bg-white p-4 font-bold text-slate-900 outline-indigo-400 placeholder:text-slate-400" placeholder="E-posta" type="email" />

            {!forgot ? (
              <>
                <div className="relative">
                  <input value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} className="w-full rounded-2xl border-2 border-slate-100 bg-white p-4 pr-12 font-bold text-slate-900 outline-indigo-400 placeholder:text-slate-400" placeholder="Şifre" type={showPassword ? "text" : "password"} />
                  <button type="button" onClick={() => setShowPassword((value) => !value)} className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-500">
                    {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                  </button>
                </div>
                {register ? (
                  <input value={form.confirmPassword} onChange={(event) => setForm({ ...form, confirmPassword: event.target.value })} className="w-full rounded-2xl border-2 border-slate-100 bg-white p-4 font-bold text-slate-900 outline-indigo-400 placeholder:text-slate-400" placeholder="Şifre tekrar" type={showPassword ? "text" : "password"} />
                ) : (
                  <div className="flex items-center justify-between gap-3 text-sm font-black">
                    <label className="flex items-center gap-2 text-slate-600">
                      <input type="checkbox" checked={form.remember} onChange={(event) => setForm({ ...form, remember: event.target.checked })} />
                      Beni hatırla
                    </label>
                    <Link to="/forgot-password" className="text-indigo-600">Şifremi unuttum</Link>
                  </div>
                )}
              </>
            ) : null}

            {register ? (
              <>
                <div className="w-full rounded-2xl border-2 border-slate-100 bg-white p-4 text-sm font-black text-slate-700">
                  Hesap türü: Öğrenci
                </div>
                <select value={form.grade} onChange={(event) => setForm({ ...form, grade: event.target.value })} className="w-full rounded-2xl border-2 border-slate-100 bg-white p-4 font-bold text-slate-900 outline-indigo-400">
                  {["5. sınıf", "6. sınıf", "7. sınıf", "8. sınıf", "9. sınıf", "10. sınıf"].map((item) => <option key={item}>{item}</option>)}
                </select>
                <select value={form.goal} onChange={(event) => setForm({ ...form, goal: event.target.value })} className="w-full rounded-2xl border-2 border-slate-100 bg-white p-4 font-bold text-slate-900 outline-indigo-400">
                  {["LGS'ye hazırlanmak", "Yazılılara hazırlanmak", "Günlük tekrar yapmak"].map((item) => <option key={item}>{item}</option>)}
                </select>
              </>
            ) : null}

            {status ? <div className={`rounded-2xl p-3 text-sm font-black ${status.includes("bulundu") || status.includes("oluşturuldu") ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-700"}`}>{status}</div> : null}
            <PrimaryButton type="submit" disabled={loading || checkingSession} className="w-full">
              {loading ? "Bağlanıyor..." : forgot ? "Hesabı kontrol et" : register ? "Kayıt Ol" : "Giriş Yap"}
            </PrimaryButton>
            {!forgot ? (
              <div className="rounded-2xl border border-slate-100 bg-slate-50 p-3 text-center text-xs font-bold text-slate-500">
                Gmail adresinle normal e-posta hesabı oluşturabilirsin. Ek bağlantı gerekmez.
              </div>
            ) : null}
          </div>
          <div className="mt-5 flex flex-wrap justify-center gap-3 text-sm font-black">
            {register ? <Link to="/login" className="text-indigo-600">Zaten hesabın var mı? Giriş yap</Link> : <Link to="/register" className="text-indigo-600">Hesabın yok mu? Kayıt ol</Link>}
            {forgot ? <Link to="/login" className="text-indigo-600">Giriş sayfasına dön</Link> : null}
            <Link to="/blog" className="text-indigo-600">Blog</Link>
          </div>
        </form>
      </section>
    </main>
  );
}

function AuthLoading() {
  return (
    <main className="grid min-h-dvh place-items-center bg-slate-50 px-4 text-slate-900">
      <div className="rounded-[2rem] border border-white/80 bg-white/90 p-6 text-center shadow-2xl shadow-indigo-950/10">
        <div className="mx-auto h-11 w-11 animate-spin rounded-full border-4 border-indigo-100 border-t-indigo-600" />
        <p className="mt-4 text-lg font-black">Oturum kontrol ediliyor</p>
        <p className="mt-1 text-sm font-bold text-slate-500">Giriş durumun yükleniyor.</p>
      </div>
    </main>
  );
}

function ClerkAuthPage({ mode }) {
  const { isLoaded, isSignedIn } = useAuth();
  const register = mode === "register";
  const signInRedirect = import.meta.env.VITE_CLERK_SIGN_IN_FORCE_REDIRECT_URL || "/app/dashboard";
  const signUpRedirect = import.meta.env.VITE_CLERK_SIGN_UP_FORCE_REDIRECT_URL || "/app/dashboard";
  const signInFallback = import.meta.env.VITE_CLERK_SIGN_IN_FALLBACK_REDIRECT_URL || signInRedirect;
  const signUpFallback = import.meta.env.VITE_CLERK_SIGN_UP_FALLBACK_REDIRECT_URL || signUpRedirect;
  const clerkAppearance = {
    layout: {
      logoImageUrl: brandConfig.brandImage || brandConfig.profileImage || brandConfig.appIcon,
    },
    variables: {
      colorPrimary: "#4F46E5",
      colorText: "#0F172A",
      colorTextSecondary: "#64748B",
      colorBackground: "#FFFFFF",
      colorInputBackground: "#FFFFFF",
      colorInputText: "#0F172A",
      borderRadius: "1.1rem",
      fontFamily: "Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif",
    },
    elements: {
      rootBox: "kk-clerk-root",
      cardBox: "kk-clerk-card-box",
      card: "kk-clerk-card",
      header: "kk-clerk-header",
      logoBox: "kk-clerk-brand-logo-box",
      logoImage: "kk-clerk-brand-logo",
      headerTitle: "kk-clerk-title",
      headerSubtitle: "kk-clerk-subtitle",
      socialButtonsBlockButton: "kk-clerk-social-button",
      formButtonPrimary: "kk-clerk-primary",
      formFieldInput: "kk-clerk-input",
      footer: "kk-clerk-footer",
      footerAction: "kk-clerk-footer-action",
      footerPages: "kk-clerk-footer-pages",
    },
  };

  if (!isLoaded) return <AuthLoading />;

  if (isSignedIn) {
    return <Navigate to="/app/dashboard" replace />;
  }

  return (
    <main className="kk-clerk-auth-page grid min-h-dvh place-items-center overflow-x-hidden px-4 py-10 text-slate-900">
      <section className="grid w-full max-w-[calc(100vw-2rem)] gap-5 lg:max-w-5xl lg:grid-cols-[1fr_430px] lg:items-center">
        <div className="kk-clerk-side-panel hidden rounded-[2.4rem] p-8 text-white shadow-2xl shadow-indigo-950/20 lg:block">
          <div className="inline-flex rounded-full border border-white/20 bg-white/14 px-4 py-2 text-sm font-black backdrop-blur">
            Clerk ile güvenli giriş
          </div>
          <h1 className="mt-6 text-5xl font-black leading-tight">Hesabını güvenli aç, ilerlemeni Supabase profilinle eşleştir.</h1>
          <p className="mt-4 max-w-xl font-bold leading-7 text-white/82">
            KonuKazan canlı ortamda Clerk oturumu kullanır. Supabase tarafında profil kaydı Clerk user id ile otomatik bağlanır.
          </p>
          <div className="mt-6 grid gap-3">
            {[
              "Frontend tarafında sadece publishable/public key kullanılır.",
              "Supabase RLS, Clerk session token içindeki kullanıcı kimliğini doğrular.",
              "İlk girişte profil yoksa otomatik oluşturulur.",
            ].map((item) => (
              <div key={item} className="flex items-center gap-3 rounded-3xl border border-white/16 bg-white/14 p-4 font-black backdrop-blur">
                <ShieldCheck size={20} /> {item}
              </div>
            ))}
          </div>
        </div>

        <div className="kk-auth-card min-w-0 w-full overflow-hidden rounded-[2rem] border border-white/80 bg-white/92 p-5 shadow-2xl shadow-indigo-950/10 backdrop-blur-2xl sm:p-6">
          <div className="kk-auth-card-header mb-6 flex items-center justify-between gap-3">
            <Logo />
            <Link to="/blog" className="rounded-2xl border border-slate-100 bg-slate-50 px-4 py-2 text-sm font-black text-indigo-600 shadow-sm transition hover:-translate-y-0.5 hover:border-indigo-100">
              Blog
            </Link>
          </div>
          {register ? (
            <SignUp
              appearance={clerkAppearance}
              signInUrl="/sign-in"
              fallbackRedirectUrl={signUpFallback}
              forceRedirectUrl={signUpRedirect}
            />
          ) : (
            <SignIn
              appearance={clerkAppearance}
              signUpUrl="/sign-up"
              fallbackRedirectUrl={signInFallback}
              forceRedirectUrl={signInRedirect}
            />
          )}
        </div>
      </section>
    </main>
  );
}
