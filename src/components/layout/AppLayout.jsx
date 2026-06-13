import { useEffect, useRef, useState } from "react";
import { BarChart3, BookOpen, Bot, ClipboardCheck, FileCheck2, Home, LogOut, Menu, Moon, NotebookPen, PlaySquare, School, ShieldCheck, ShoppingBag, Sun, Target, Trophy, User, X } from "lucide-react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { isBtylckAdminIdentity } from "../../config/adminAccess";
import { brandConfig } from "../../config/brand";
import { clearAuthSession, updateLocalUserMetadata } from "../../lib/supabaseAuth";
import { updateProfileFields } from "../../lib/supabaseDb";
import { studentDisplayName } from "../../utils/displayName";
import { normalizeUsername, validateSafeName, validateUsername } from "../../utils/profileValidation";
import { CoinCounter, HeartCounter } from "../ui/Counters";
import { Logo } from "../ui/Logo";
import { ProfilePhoto } from "../ui/ProfilePhoto";

const mainTabs = [
  { to: "/app/dashboard", label: "Ana Sayfa", icon: Home },
  { to: "/app/path", label: "Ders Yolu", icon: BookOpen },
  { to: "/app/exams", label: "Sınavlar", icon: FileCheck2 },
  { to: "/app/tests", label: "Testler", icon: Target },
  { to: "/app/videos", label: "Videolar", icon: PlaySquare },
  { to: "/app/notes", label: "Notlar", icon: NotebookPen },
  { to: "/app/league", label: "Lig", icon: Trophy },
];

const sideTabs = [
  ...mainTabs,
  { to: "/app/profile", label: "Profil", icon: User },
  { to: "/app/wrongs", label: "Yanlışlarım", icon: BarChart3 },
  { to: "/app/stats", label: "İstatistik", icon: BarChart3 },
  { to: "/app/reports", label: "Raporlar", icon: ClipboardCheck },
  { to: "/app/coach", label: "Derslit", icon: Bot },
  { to: "/app/shop", label: "Mağaza", icon: ShoppingBag },
  { to: "/app/admin", label: "Admin Paneli", icon: ShieldCheck, roles: ["admin"] },
  { to: "/app/teacher", label: "Öğretmen", icon: School, roles: ["teacher"] },
];

const bottomTabs = [
  { to: "/app/dashboard", label: "Ana Sayfa", shortLabel: "Ana Sayfa", icon: Home },
  { to: "/app/path", label: "Yol", shortLabel: "Yol", icon: BookOpen },
  { to: "/app/tests", label: "Test", shortLabel: "Test", icon: Target },
  { to: "/app/videos", label: "Video", shortLabel: "Video", icon: PlaySquare },
  { to: "/app/profile", label: "Profil", shortLabel: "Profil", icon: User },
];

function navClass({ isActive }) {
  return `kk-sidebar-link button-pop relative isolate flex min-h-10 items-center gap-2.5 overflow-hidden rounded-[1rem] px-3 py-2.5 text-[0.92rem] font-black leading-tight outline-none transition focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300/45 ${
    isActive
      ? "bg-gradient-to-r from-blue-600 to-cyan-500 text-white shadow-xl shadow-blue-500/25"
      : "text-slate-600 hover:bg-white/10 hover:text-blue-700"
  }`;
}

export function AppLayout({ game }) {
  const navigate = useNavigate();
  const privilegedRoleVerified = Boolean(game.state.roleVerified && (game.state.role !== "admin" || isBtylckAdminIdentity(game.state)));
  const effectiveRole = !privilegedRoleVerified && game.state.role === "admin" ? "student" : game.state.role;
  const visibleSideTabs = sideTabs.filter((tab) => !tab.roles || tab.roles.includes(effectiveRole));
  const dark = game.state.selectedTheme === "gece";
  const genderClass = game.state.gender === "female" ? "gender-female" : "gender-male";
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  async function logout() {
    await clearAuthSession();
    navigate("/login", { replace: true });
  }

  useEffect(() => {
    document.documentElement.classList.toggle("theme-night-root", dark);
    document.body.classList.toggle("theme-night", dark);
    document.body.classList.toggle("theme-light", !dark);
    return () => {
      document.documentElement.classList.remove("theme-night-root");
      document.body.classList.remove("theme-night", "theme-light");
    };
  }, [dark]);

  return (
    <div className={`${genderClass} ${dark ? "theme-night bg-[#050816] text-slate-50" : "theme-light bg-slate-50 text-slate-950"} kk-app-shell min-h-screen overflow-x-hidden pb-5 lg:pb-0`}>
      <aside className={`fixed left-0 top-0 z-20 hidden h-screen w-60 flex-col border-r p-3 shadow-2xl backdrop-blur-2xl lg:flex xl:w-64 ${dark ? "border-white/10 bg-slate-950/72 shadow-blue-950/35" : "border-white/70 bg-white/72 shadow-blue-950/10"}`}>
        <div className="kk-sidebar-brand-card rounded-[1.25rem] border border-white/60 bg-white/82 px-3 py-3 shadow-lg shadow-blue-500/8 backdrop-blur-xl">
          <Logo />
        </div>
        <nav className="kk-sidebar-nav mt-4 min-h-0 flex-1 space-y-1.5 overflow-y-auto rounded-[1.45rem] border border-white/10 bg-white/6 p-2 backdrop-blur-xl">
          {visibleSideTabs.map((tab) => {
            const Icon = tab.icon;
            return (
              <NavLink key={tab.to} to={tab.to} className={navClass}>
                <Icon className="shrink-0" size={18} /> <span className="min-w-0 truncate">{tab.label}</span>
              </NavLink>
            );
          })}
        </nav>
        <div className="kk-sidebar-mini-card relative mt-3 shrink-0 overflow-hidden rounded-[1.35rem] p-3.5 text-white">
          <div className="relative grid grid-cols-2 gap-2">
            <div>
              <p className="text-xs font-bold text-white/68">Seri</p>
              <p className="text-base font-black">{game.state.streak || 0} gün</p>
            </div>
            <div>
              <p className="text-xs font-bold text-white/68">XP</p>
              <p className="text-base font-black">{game.state.xp || 0}</p>
            </div>
          </div>
        </div>
        <button type="button" onClick={logout} className={`button-pop mt-2 flex min-h-10 shrink-0 items-center justify-center gap-2 rounded-[1rem] border px-3 py-2 text-sm font-black ${dark ? "border-white/10 bg-white/6 text-slate-200 hover:bg-rose-500/12 hover:text-rose-100" : "border-slate-200 bg-white/72 text-slate-600 shadow-sm shadow-slate-100/70 hover:bg-rose-50 hover:text-rose-700"}`}>
          <LogOut size={17} />
          Çıkış yap
        </button>
      </aside>

      <main className="app-stage mx-auto max-w-[1680px] bg-transparent px-4 pb-5 pt-6 lg:pb-5 lg:pl-64 lg:pr-6 lg:pt-6 xl:pl-72">
        <div className="mx-auto max-w-[1480px]">
          <TopHeader game={game} desktop onMenuClick={() => setMobileMenuOpen(true)} />
          <Outlet context={game} />
          <footer className={`mt-8 pb-6 text-center text-xs font-semibold ${dark ? "text-slate-400" : "text-slate-500"}`}>
            © 2026 KonuKazan.com. Tüm hakları saklıdır.
          </footer>
        </div>
      </main>

      {mobileMenuOpen ? (
        <div className="kk-mobile-nav-layer lg:hidden">
          <button type="button" aria-label="Menüyü kapat" className="kk-mobile-nav-backdrop" onClick={() => setMobileMenuOpen(false)} />
          <section className={`kk-mobile-nav-panel ${dark ? "is-dark" : "is-light"}`}>
            <div className="kk-mobile-nav-head">
              <Logo />
              <button type="button" aria-label="Menüyü kapat" onClick={() => setMobileMenuOpen(false)} className="kk-mobile-nav-close button-pop">
                <X size={20} />
              </button>
            </div>
            <div className="kk-mobile-nav-profile">
              <ProfilePhoto game={game} size="md" editable className="border-cyan-200/70" />
              <div>
                <p>{studentDisplayName(game.state)}</p>
                <span>{game.state.email || `${game.state.streak || 0} günlük seri`}</span>
              </div>
            </div>
            <nav className="kk-mobile-nav-list">
              {visibleSideTabs.map((tab) => {
                const Icon = tab.icon;
                return (
                  <NavLink
                    key={tab.to}
                    to={tab.to}
                    onClick={() => setMobileMenuOpen(false)}
                    className={({ isActive }) => `kk-mobile-nav-link ${isActive ? "is-active" : ""}`}
                  >
                    <Icon size={18} />
                    <span>{tab.label}</span>
                  </NavLink>
                );
              })}
            </nav>
            <button type="button" onClick={logout} className="kk-mobile-nav-logout button-pop">
              <LogOut size={17} />
              Çıkış yap
            </button>
          </section>
        </div>
      ) : null}

      <nav className={`kk-bottom-nav lg:hidden ${dark ? "is-dark" : "is-light"}`} aria-label="Mobil ana gezinme">
        {bottomTabs.map((tab) => {
          const Icon = tab.icon;
          return (
            <NavLink key={tab.to} to={tab.to} aria-label={tab.label}>
              <Icon size={20} />
              <span>{tab.shortLabel}</span>
            </NavLink>
          );
        })}
      </nav>
    </div>
  );
}

function TopHeader({ game, desktop = false, onMenuClick }) {
  const navigate = useNavigate();
  const location = useLocation();
  const dark = game.state.selectedTheme === "gece";
  const greetingName = studentDisplayName(game.state);
  function toggleTheme() {
    game.saveProfile({ selectedTheme: dark ? "gunduz" : "gece", theme: dark ? "light" : "dark" });
  }

  async function logout() {
    await clearAuthSession();
    navigate("/login", { replace: true });
  }

  return (
    <header className={`relative z-30 mb-6 flex items-center justify-between gap-3 ${desktop ? "" : "lg:hidden"}`}>
      <div className="flex items-center gap-3">
        <ProfileMenu key={location.pathname} game={game} />
        <div className={`kk-header-copy ${desktop ? "lg:block" : ""}`}>
          <p className={dark ? "text-sm font-black text-cyan-200" : "text-sm font-black text-blue-600"}>{brandConfig.appName}</p>
          <p className={dark ? "text-xl font-black text-white" : "text-xl font-black text-slate-950"}>
            Merhaba {greetingName} 👋
          </p>
          <p className={dark ? "text-sm font-bold text-slate-300" : "text-sm font-bold text-slate-500"}>Bugünkü rotan hazır.</p>
        </div>
        <div className={desktop ? "hidden" : ""}><Logo compact /></div>
      </div>
      <div className="flex items-center gap-2">
        <button type="button" onClick={onMenuClick} aria-label="Tüm menüyü aç" className={`button-pop grid h-12 w-12 place-items-center rounded-2xl border font-black shadow-lg lg:hidden ${dark ? "border-white/10 bg-white/8 text-cyan-100 shadow-blue-950/20" : "border-white/70 bg-white/85 text-blue-700 shadow-blue-950/10"}`}>
          <Menu size={20} />
        </button>
        <button type="button" onClick={toggleTheme} aria-label="Tema değiştir" className={`button-pop grid h-12 w-12 place-items-center rounded-2xl border font-black shadow-lg ${dark ? "border-white/10 bg-white/8 text-yellow-200 shadow-blue-950/20" : "border-white/70 bg-white/85 text-blue-700 shadow-blue-950/10"}`}>
          {dark ? <Sun size={20} /> : <Moon size={20} />}
        </button>
        <button type="button" onClick={() => navigate("/blog")} aria-label="Bloglar sayfasını aç" className="kk-header-blog-button button-pop relative hidden h-12 items-center justify-center rounded-2xl border border-white/70 bg-white/90 px-4 text-sm font-black text-blue-700 shadow-lg shadow-blue-950/10 sm:inline-flex">
          Bloglar
          <span className="absolute -right-1.5 -top-1.5 grid h-5 min-w-5 place-items-center rounded-full border-2 border-white bg-red-500 px-1 text-[0.68rem] font-black leading-none text-white shadow-md shadow-red-500/30">1</span>
        </button>
        <div className={`kk-header-streak-chip hidden rounded-2xl border px-4 py-3 text-sm font-black shadow-lg sm:block ${dark ? "border-white/10 bg-white/8 text-cyan-100 shadow-blue-950/20" : "border-white/70 bg-white/85 text-blue-700 shadow-blue-950/10"}`}>
          🔥 {game.state.streak || 0} günlük seri
        </div>
        <HeartCounter count={game.state.hearts} />
        <CoinCounter count={game.state.coins} />
        <button type="button" onClick={logout} aria-label="Çıkış yap" className={`button-pop hidden h-12 items-center gap-2 rounded-2xl border px-3 text-sm font-black shadow-lg md:flex ${dark ? "border-rose-300/15 bg-rose-500/12 text-rose-100 shadow-blue-950/20" : "border-rose-100 bg-white/85 text-rose-600 shadow-blue-950/10"}`}>
          <LogOut size={18} />
          Çıkış
        </button>
      </div>
    </header>
  );
}

function ProfileMenu({ game }) {
  const navigate = useNavigate();
  const menuRef = useRef(null);
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [form, setForm] = useState({
    firstName: game.state.firstName || brandConfig.defaultFirstName,
    lastName: game.state.lastName || brandConfig.defaultLastName,
    username: game.state.username || "",
  });

  async function saveProfile(event) {
    event.preventDefault();
    setMessage("");
    const username = normalizeUsername(form.username);
    const validation =
      validateSafeName(form.firstName, "Ad") ||
      validateSafeName(form.lastName, "İsim") ||
      validateUsername(username);
    if (validation) {
      setMessage(validation);
      return;
    }
    setSaving(true);
    try {
      if (!game.state.userId?.startsWith("demo-") && !game.state.userId?.startsWith("local-") && game.state.userId) {
        await updateProfileFields(game.state, {
          firstName: form.firstName.trim(),
          lastName: form.lastName.trim(),
          username,
        });
      }
      const displayName = `${form.firstName.trim()} ${form.lastName.trim()}`.trim();
      updateLocalUserMetadata(game.state.userId, {
        firstName: form.firstName.trim(),
        first_name: form.firstName.trim(),
        lastName: form.lastName.trim(),
        last_name: form.lastName.trim(),
        name: displayName,
        full_name: displayName,
        displayName,
        display_name: displayName,
        username,
      });
      game.saveProfile({
        firstName: form.firstName.trim(),
        lastName: form.lastName.trim(),
        username,
        name: displayName,
        displayName,
        profileLink: `@${username}`,
        selectedTheme: game.state.selectedTheme,
      });
      setMessage("Profil güncellendi.");
    } catch (error) {
      const text = String(error?.message || "");
      setMessage(text.includes("duplicate") || text.includes("profiles_username_key") ? "Bu kullanıcı adı alınmış. Lütfen farklı bir ad seç." : text || "Profil güncellenemedi.");
    } finally {
      setSaving(false);
    }
  }

  async function logout() {
    await clearAuthSession();
    setOpen(false);
    navigate("/login", { replace: true });
  }

  useEffect(() => {
    if (!open) return undefined;
    function handlePointerDown(event) {
      if (!menuRef.current?.contains(event.target)) setOpen(false);
    }
    function handleKeyDown(event) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  return (
    <div ref={menuRef} className="relative">
      <ProfilePhoto
        game={game}
        size="sm"
        className="kk-profile-trigger border-cyan-200/70"
        onClick={() => setOpen((value) => !value)}
        ariaLabel="Profil menüsünü aç"
      />
      {open ? (
        <div className="absolute left-0 top-16 w-[min(92vw,380px)] rounded-[1.8rem] border border-white/10 bg-slate-950/92 p-5 text-white shadow-2xl shadow-blue-950/45 backdrop-blur-2xl">
          <div className="flex items-center gap-3">
            <ProfilePhoto game={game} size="md" editable className="border-cyan-200/70" />
            <div>
              <p className="text-lg font-black">{studentDisplayName(game.state)}</p>
              <p className="text-sm font-bold text-slate-400">{game.state.email || "E-posta bekleniyor"}</p>
            </div>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-2 text-sm font-black">
            <Info label="Günlük seri" value={`🔥 ${game.state.streak || 0}`} />
            <Info label="En uzun seri" value={`${game.state.longestStreak || 0} gün`} />
            <Info label="Son aktif gün" value={game.state.lastActiveDate || "Bugün"} />
            <Info label="Tema" value={game.state.selectedTheme === "gece" ? "Karanlık" : "Beyaz"} />
          </div>
          <form onSubmit={saveProfile} className="mt-4 space-y-2">
            <input value={form.firstName} maxLength={10} onChange={(event) => setForm({ ...form, firstName: event.target.value })} className="w-full rounded-2xl border border-white/10 bg-white/8 p-3 font-bold text-white outline-blue-400" placeholder="Ad" />
            <input value={form.lastName} maxLength={10} onChange={(event) => setForm({ ...form, lastName: event.target.value })} className="w-full rounded-2xl border border-white/10 bg-white/8 p-3 font-bold text-white outline-blue-400" placeholder="İsim" />
            <input value={form.username} maxLength={10} onChange={(event) => setForm({ ...form, username: event.target.value })} className="w-full rounded-2xl border border-white/10 bg-white/8 p-3 font-bold text-white outline-blue-400" placeholder="Kullanıcı adı" />
            {message ? <p className={`rounded-2xl p-3 text-sm font-black ${message.includes("güncellendi") ? "bg-emerald-400/15 text-emerald-200" : "bg-rose-500/15 text-rose-200"}`}>{message}</p> : null}
            <button type="submit" disabled={saving} className="button-pop w-full rounded-2xl bg-gradient-to-r from-blue-600 to-cyan-400 px-4 py-3 font-black text-white shadow-xl shadow-blue-950/25">
              {saving ? "Kaydediliyor..." : "Profili Kaydet"}
            </button>
            <button type="button" onClick={logout} className="button-pop w-full rounded-2xl border border-white/10 bg-white/8 px-4 py-3 font-black text-rose-100 hover:bg-rose-500/20">
              Çıkış yap
            </button>
          </form>
        </div>
      ) : null}
    </div>
  );
}

function Info({ label, value }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-white/8 p-3">
      <p className="text-[11px] text-slate-400">{label}</p>
      <p className="mt-1 text-white">{value}</p>
    </div>
  );
}

