import { ArrowLeft, BarChart3, BookOpen, CalendarCheck2, Eye, EyeOff, ShieldCheck, Sparkles, Target } from "lucide-react";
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
    if (register) return "Ücretsiz hesap oluştur";
    return "Giriş Yap";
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

  if (clerkAuthReady) return <ClerkAuthPage game={game} mode={mode} initialIdentifier={new URLSearchParams(location.search).get("identifier") || ""} />;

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
    <main className="kk-clerk-auth-page kk-local-auth-page kk-entry-auth-page grid min-h-dvh place-items-center overflow-x-hidden px-4 py-10 text-slate-900">
      <section className="kk-auth-single-shell kk-entry-auth-shell w-full max-w-[calc(100vw-2rem)]">
        <AuthBrandPanel register={register} forgot={forgot} />
        <form onSubmit={submit} className="kk-auth-card kk-entry-auth-card min-w-0 w-full rounded-[2rem] border border-white/80 bg-white/92 p-5 shadow-2xl shadow-indigo-950/10 backdrop-blur-2xl sm:p-6">
          <AuthCardHeader />
          <div className="kk-auth-card-logo"><Logo compact /></div>
          <h1 className="mt-8 text-3xl font-black">{title}</h1>
          <p className="mt-2 font-semibold text-slate-500">
            {forgot ? "E-posta adresindeki hesabını güvenle kontrol edelim." : register ? "Birkaç bilgiyle sakin çalışma alanını oluştur." : "KonuKazan çalışma alanına devam et."}
          </p>

          <p className="mt-5 flex items-center gap-2 rounded-2xl bg-indigo-50 p-3 text-sm font-black text-indigo-800">
            <Sparkles size={17} /> Yerel hesap sistemi aktif. Kurulum yapmadan bu cihazda kalıcı çalışır.
          </p>

          <div className="mt-6 space-y-3">
            {register ? (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <label className="kk-auth-field"><span>Ad</span><input value={form.firstName} maxLength={10} onChange={(event) => setForm({ ...form, firstName: event.target.value })} placeholder="Adınız" /></label>
                <label className="kk-auth-field"><span>Soyad</span><input value={form.lastName} maxLength={10} onChange={(event) => setForm({ ...form, lastName: event.target.value })} placeholder="Soyadınız" /></label>
                <label className="kk-auth-field sm:col-span-2"><span>Kullanıcı adı</span><input value={form.username} maxLength={10} onChange={(event) => setForm({ ...form, username: event.target.value })} placeholder="kullanici_adi" /></label>
              </div>
            ) : null}

            <label className="kk-auth-field"><span>E-posta adresi</span><input value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} placeholder="ornek@email.com" type="email" autoComplete="email" /></label>

            {!forgot ? (
              <>
                <label className="kk-auth-field"><span>Şifre</span><div className="kk-auth-password-wrap">
                  <input value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} placeholder="Şifrenizi girin" type={showPassword ? "text" : "password"} autoComplete={register ? "new-password" : "current-password"} />
                  <button type="button" onClick={() => setShowPassword((value) => !value)} aria-label={showPassword ? "Şifreyi gizle" : "Şifreyi göster"}>
                    {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                  </button>
                </div></label>
                {register ? (
                  <label className="kk-auth-field"><span>Şifre tekrar</span><input value={form.confirmPassword} onChange={(event) => setForm({ ...form, confirmPassword: event.target.value })} placeholder="Şifrenizi tekrar girin" type={showPassword ? "text" : "password"} autoComplete="new-password" /></label>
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

            {status ? <div aria-live="polite" className={`rounded-2xl p-3 text-sm font-black ${status.includes("bulundu") || status.includes("oluşturuldu") ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-700"}`}>{status}</div> : null}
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
            {register ? <Link to="/sign-in" className="text-indigo-600">Zaten hesabın var mı? Giriş Yap</Link> : <Link to="/sign-up" className="text-indigo-600">Henüz hesabın yok mu? Ücretsiz hesap oluştur</Link>}
            {forgot ? <Link to="/login" className="text-indigo-600">Giriş sayfasına dön</Link> : null}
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

function ClerkAuthPage({ mode, initialIdentifier = "" }) {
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
      dividerLine: "kk-clerk-divider-line",
      dividerText: "kk-clerk-divider-text",
      formFieldLabel: "kk-clerk-form-field-label",
      formButtonPrimary: "kk-clerk-primary",
      formFieldInput: "kk-clerk-input",
      formFieldErrorText: "kk-clerk-error-text",
      formFieldInputShowPasswordButton: "kk-clerk-password-toggle",
      footer: "kk-clerk-footer",
      footerAction: "kk-clerk-footer-action",
      footerActionText: "kk-clerk-footer-text",
      footerActionLink: "kk-clerk-footer-link",
      footerPages: "kk-clerk-footer-pages",
    },
  };

  if (!isLoaded) return <AuthLoading />;

  if (isSignedIn) {
    return <Navigate to="/app/dashboard" replace />;
  }

  return (
    <main className="kk-clerk-auth-page kk-entry-auth-page grid min-h-dvh place-items-center overflow-x-hidden px-4 py-10 text-slate-900">
      <section className="kk-auth-single-shell kk-entry-auth-shell w-full max-w-[calc(100vw-2rem)]">
        <AuthBrandPanel register={register} />
        <div className="kk-auth-card kk-entry-auth-card min-w-0 w-full overflow-hidden rounded-[2rem] border border-white/80 bg-white/92 p-5 shadow-2xl shadow-indigo-950/10 backdrop-blur-2xl sm:p-6">
          <AuthCardHeader />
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
              initialValues={initialIdentifier ? { identifier: initialIdentifier } : undefined}
              fallbackRedirectUrl={signInFallback}
              forceRedirectUrl={signInRedirect}
            />
          )}
        </div>
      </section>
    </main>
  );
}

function AuthBrandPanel({ register = false, forgot = false }) {
  return (
    <aside className="kk-entry-auth-brand">
      <Link to="/" className="kk-entry-auth-home" aria-label="KonuKazan ana sayfasına dön">
        <Logo />
      </Link>
      <div className="kk-entry-auth-brand-copy">
        <span><ShieldCheck size={17} /> KonuKazan’a hoş geldin</span>
        <h2>{forgot ? "Hesabına yeniden ulaş." : register ? "Sakin bir LGS rotası oluştur." : <>Çalışma rotana <em>kaldığın yerden</em> devam et.</>}</h2>
        <p>{register ? "Kişisel çalışma rotanı birkaç adımda oluştur." : "Konu takibin, mini testlerin, yanlış analizin ve Derslit önerilerin tek bir sakin çalışma alanında seni bekliyor."}</p>
      </div>
      <div className="kk-entry-auth-benefits" aria-label="KonuKazan çalışma araçları">
        <span><BookOpen size={16} /> Konu takibi</span>
        <span><Target size={16} /> Mini testler</span>
        <span><BarChart3 size={16} /> Yanlış analizi</span>
        <span><CalendarCheck2 size={16} /> Günlük çalışma rotası</span>
      </div>
      <div className="kk-entry-auth-preview">
        <div><span>Bugünkü rota</span><small>15 dakika</small></div>
        <strong>Matematik — Problem soruları</strong>
        <p>20 soru · kısa tekrar</p>
        <div><Sparkles size={16} /><span>Derslit önerisi hazır</span></div>
      </div>
    </aside>
  );
}

function AuthCardHeader() {
  return (
    <div className="kk-auth-card-header">
      <span className="kk-auth-secure-pill"><ShieldCheck size={16} /> Güvenli giriş</span>
      <Link to="/" className="kk-auth-home-link"><ArrowLeft size={16} /> Ana sayfaya dön</Link>
    </div>
  );
}
