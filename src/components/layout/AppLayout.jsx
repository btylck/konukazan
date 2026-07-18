import { useEffect, useRef, useState } from "react";
import { BarChart3, BookOpen, Bot, Calculator, ChevronRight, ClipboardCheck, Coins, FileCheck2, Flame, Heart, Home, LogOut, Menu, Newspaper, NotebookPen, PlaySquare, School, ShieldCheck, ShoppingBag, Sparkles, Target, Trophy, User, X } from "lucide-react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { isBtylckAdminIdentity } from "../../config/adminAccess";
import { brandConfig } from "../../config/brand";
import { turkeyLocations } from "../../data/turkeyLocations";
import { clearAuthSession, updateLocalUserMetadata } from "../../lib/supabaseAuth";
import { updateProfileFields } from "../../lib/supabaseDb";
import { studentDisplayName } from "../../utils/displayName";
import { normalizeUsername, validateSafeName, validateUsername } from "../../utils/profileValidation";
import { Logo } from "../ui/Logo";
import { ProfilePhoto } from "../ui/ProfilePhoto";
import { PremiumBadge } from "../plus/PlanComponents";

const mainTabs = [
  { to: "/app/dashboard", label: "Ana Sayfa", icon: Home, tone: "#2563eb" },
  { to: "/app/path", label: "Ders Yolu", icon: BookOpen, tone: "#7c3aed" },
  { to: "/app/exams", label: "Sınavlar", icon: FileCheck2, tone: "#db2777" },
  { to: "/app/tests", label: "Testler", icon: Target, tone: "#ea580c" },
  { to: "/app/videos", label: "Videolar", icon: PlaySquare, tone: "#0284c7" },
  { to: "/app/notes", label: "Notlar", icon: NotebookPen, tone: "#059669" },
  { to: "/app/league", label: "Lig", icon: Trophy, tone: "#ca8a04" },
];

const sideTabs = [
  ...mainTabs,
  { to: "/app/obp", label: "OBP Hesapla", icon: Calculator, tone: "#4f46e5" },
  { to: "/app/profile", label: "Profil", icon: User, tone: "#2563eb" },
  { to: "/app/wrongs", label: "Yanlışlarım", icon: BarChart3, tone: "#dc2626" },
  { to: "/app/stats", label: "İstatistik", icon: BarChart3, tone: "#7c3aed" },
  { to: "/app/reports", label: "Raporlar", icon: ClipboardCheck, tone: "#0891b2" },
  { to: "/app/coach", label: "Derslit", icon: Bot, tone: "#9333ea" },
  { to: "/app/plus", label: "KonuKazan+", icon: Sparkles, tone: "#d97706" },
  { to: "/app/shop", label: "Mağaza", icon: ShoppingBag, tone: "#ea580c" },
  { to: "/app/admin", label: "Admin Paneli", icon: ShieldCheck, tone: "#059669", roles: ["admin"] },
  { to: "/app/teacher", label: "Öğretmen", icon: School, tone: "#2563eb", roles: ["teacher"] },
];

const bottomTabs = [
  { to: "/app/dashboard", label: "Ana Sayfa", shortLabel: "Ana Sayfa", icon: Home },
  { to: "/app/path", label: "Ders Yolu", shortLabel: "Ders Yolu", icon: BookOpen },
  { to: "/app/tests", label: "Testler", shortLabel: "Testler", icon: Target },
  { to: "/app/videos", label: "Videolar", shortLabel: "Videolar", icon: PlaySquare },
  { to: "/app/profile", label: "Profil", shortLabel: "Profil", icon: User },
];

function navClass({ isActive }) {
  return `kk-sidebar-link button-pop relative isolate flex min-h-[44px] items-center gap-2 overflow-hidden rounded-[0.9rem] px-2.5 py-2 text-[0.86rem] font-black leading-tight outline-none transition focus:outline-none focus-visible:ring-2 focus-visible:ring-neutral-400/35 ${
    isActive
      ? "bg-indigo-900 text-white shadow-none"
      : "text-slate-600 hover:bg-indigo-50 hover:text-indigo-700"
  }`;
}

export function AppLayout({ game }) {
  const navigate = useNavigate();
  const privilegedRoleVerified = Boolean(game.state.roleVerified && (game.state.role !== "admin" || isBtylckAdminIdentity(game.state)));
  const effectiveRole = !privilegedRoleVerified && game.state.role === "admin" ? "student" : game.state.role;
  const visibleSideTabs = sideTabs.filter((tab) => !tab.roles || tab.roles.includes(effectiveRole));
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [sidebarHint, setSidebarHint] = useState(null);

  function showSidebarHint(event, tab) {
    const bounds = event.currentTarget.getBoundingClientRect();
    const top = Math.max(30, Math.min(window.innerHeight - 30, bounds.top + bounds.height / 2));
    setSidebarHint({ label: tab.label, top, tone: tab.tone });
  }

  async function logout() {
    await clearAuthSession();
    navigate("/login", { replace: true });
  }

  useEffect(() => {
    document.documentElement.classList.remove("theme-night-root");
    document.body.classList.remove("theme-night");
    document.body.classList.add("theme-light");
    if (game.state.selectedTheme !== "gunduz" || game.state.theme === "dark") {
      game.saveProfile({ selectedTheme: "gunduz", theme: "light" });
    }
    return () => {
      document.documentElement.classList.remove("theme-night-root");
      document.body.classList.remove("theme-night", "theme-light");
    };
  }, [game, game.state.selectedTheme, game.state.theme]);

  return (
    <div className={`theme-light kk-paper-page text-slate-900 kk-app-shell min-h-screen overflow-x-hidden pb-5 lg:pb-0`}>
      <aside className="kk-desktop-sidebar fixed left-0 top-0 z-20 hidden h-[100dvh] w-[240px] flex-col overflow-hidden border-r border-slate-200 bg-[#F8FAFC]/95 p-2.5 shadow-none lg:flex">
        <div className="kk-sidebar-brand-card shrink-0 rounded-[1rem] border border-slate-200 bg-[#FFFFFF] px-2.5 py-2.5 shadow-sm shadow-neutral-950/5">
          <Logo />
        </div>
        <nav className="kk-sidebar-nav mt-2.5 min-h-0 flex-1 space-y-1 overflow-y-auto rounded-[1rem] border border-slate-200 bg-[#FFFFFF]/80 p-1.5 pb-3 shadow-inner shadow-neutral-950/5">
          {visibleSideTabs.map((tab) => {
            const Icon = tab.icon;
            return (
              <NavLink
                key={tab.to}
                to={tab.to}
                className={navClass}
                aria-label={tab.label}
                onMouseEnter={(event) => showSidebarHint(event, tab)}
                onMouseLeave={() => setSidebarHint(null)}
                onFocus={(event) => showSidebarHint(event, tab)}
                onBlur={() => setSidebarHint(null)}
              >
                <Icon className="shrink-0" size={17} /> <span className="kk-sidebar-label min-w-0 truncate">{tab.label}</span>
              </NavLink>
            );
          })}
        </nav>
        <div className="kk-sidebar-mini-card relative mt-2.5 shrink-0 overflow-hidden rounded-[1rem] border border-neutral-800 bg-indigo-900 p-2.5 text-[#ffffff] shadow-sm shadow-neutral-950/10">
          <div className="relative grid grid-cols-2 gap-1.5">
            <div className="kk-sidebar-stat-chip" aria-label={`${game.state.streak || 0} günlük seri`} title={`${game.state.streak || 0} günlük seri`}>
              <Trophy size={15} aria-hidden="true" />
              <p className="text-[0.68rem] font-bold leading-none text-white/68">Seri</p>
              <p className="mt-1 text-sm font-black leading-none">{game.state.streak || 0}</p>
            </div>
            <div className="kk-sidebar-stat-chip" aria-label={`${game.state.xp || 0} XP`} title={`${game.state.xp || 0} XP`}>
              <BarChart3 size={15} aria-hidden="true" />
              <p className="text-[0.68rem] font-bold leading-none text-white/68">XP</p>
              <p className="mt-1 text-sm font-black leading-none">{game.state.xp || 0}</p>
            </div>
          </div>
        </div>
        <button type="button" onClick={logout} aria-label="Çıkış yap" title="Çıkış yap" className="kk-sidebar-logout button-pop mt-2 flex min-h-[38px] shrink-0 items-center justify-center gap-1.5 rounded-[0.9rem] border border-slate-200 bg-[#FFFFFF] px-2.5 py-1.5 text-[0.82rem] font-black text-slate-600 shadow-sm shadow-neutral-950/5 hover:bg-rose-50 hover:text-rose-700">
          <LogOut size={17} />
          <span className="kk-sidebar-logout-label">Çıkış yap</span>
        </button>
      </aside>

      {sidebarHint ? (
        <div
          className="kk-sidebar-hover-bar"
          style={{ top: `${sidebarHint.top}px`, "--kk-sidebar-hint-tone": sidebarHint.tone }}
          aria-hidden="true"
        >
          <span>{sidebarHint.label}</span>
        </div>
      ) : null}

      <main className="app-stage mx-auto max-w-[1680px] bg-transparent px-4 pb-5 pt-6 lg:pb-5 lg:pl-[256px] lg:pr-6 lg:pt-5 xl:pl-[256px]">
        <div className="mx-auto max-w-[1480px]">
          <TopHeader game={game} desktop onMenuClick={() => setMobileMenuOpen(true)} />
          <Outlet context={game} />
          <footer className="mt-8 pb-6 text-center text-xs font-semibold text-slate-500">
            KonuKazan © 2026 — Batu Yalçuk tarafından geliştirilmiştir.
          </footer>
        </div>
      </main>

      {mobileMenuOpen ? (
        <div className="kk-mobile-nav-layer lg:hidden">
          <button type="button" aria-label="Menüyü kapat" className="kk-mobile-nav-backdrop" onClick={() => setMobileMenuOpen(false)} />
          <section className="kk-mobile-nav-panel is-light">
            <div className="kk-mobile-nav-head">
              <Logo />
              <button type="button" aria-label="Menüyü kapat" onClick={() => setMobileMenuOpen(false)} className="kk-mobile-nav-close button-pop">
                <X size={20} />
              </button>
            </div>
            <div className="kk-mobile-nav-profile">
              <ProfilePhoto game={game} size="md" editable className="border-slate-200" />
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

      <nav className="kk-bottom-nav is-light lg:hidden" aria-label="Mobil ana gezinme">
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
  const greetingName = studentDisplayName(game.state);
  const headerName = greetingName.replace(/^Merhaba\s+/i, "").trim() || greetingName;
  const isDashboard = location.pathname === "/app" || location.pathname === "/app/dashboard";
  const dailyGoal = Math.max(1, Number(game.state.dailyGoal || 3));
  const dailyCompleted = Math.min(dailyGoal, Math.max(0, Number(game.state.dailyCompleted || 0)));
  const dailyProgress = Math.round((dailyCompleted / dailyGoal) * 100);
  const todayLabel = new Intl.DateTimeFormat("tr-TR", { weekday: "long", day: "numeric", month: "long" }).format(new Date());

  async function logout() {
    await clearAuthSession();
    navigate("/login", { replace: true });
  }

  return (
    <header className={`kk-top-header kk-topbar-rebuilt ${isDashboard ? "is-dashboard" : ""} ${desktop ? "" : "lg:hidden"}`}>
      <div className="kk-topbar-mobile-brand" aria-hidden="true">
        <Logo compact />
      </div>

      <div className="kk-topbar-identity">
        <ProfileMenu key={location.pathname} game={game} />
        <div className="kk-topbar-identity-copy">
          <span>{brandConfig.appName} · {game.state.grade || "8. sınıf"}</span>
          <strong>Merhaba, {headerName}</strong>
          <small>{todayLabel}</small>
        </div>
      </div>

      <button type="button" className="kk-topbar-focus" onClick={() => navigate("/app/path")} aria-label="Bugünün çalışma rotasını aç">
        <span className="kk-topbar-focus-icon"><Target size={20} /></span>
        <span className="kk-topbar-focus-copy">
          <small>BUGÜNÜN ROTASI</small>
          <strong>{dailyCompleted}/{dailyGoal} görev tamamlandı</strong>
          <span className="kk-topbar-focus-track" aria-hidden="true"><i style={{ width: `${dailyProgress}%` }} /></span>
        </span>
        <ChevronRight size={18} />
      </button>

      <div className="kk-topbar-actions">
        <button type="button" onClick={onMenuClick} aria-label="Tüm menüyü aç" className="kk-topbar-menu button-pop">
          <Menu size={20} />
        </button>

        <button type="button" onClick={() => navigate("/blog")} aria-label="Bloglar sayfasını aç" className="kk-topbar-link button-pop">
          <Newspaper size={17} />
          <span>Bloglar</span>
          <b aria-label="1 yeni blog">1</b>
        </button>

        <button type="button" onClick={() => navigate("/app/plus")} aria-label="KonuKazan Plus sayfasını aç" className="kk-topbar-plus button-pop">
          <Sparkles size={16} />
          <span>{game.state.isPlus ? "Plus aktif" : "Plus'a geç"}</span>
        </button>

        <div className="kk-topbar-resources" aria-label="Hesap kaynakları">
          <button type="button" onClick={() => navigate("/app/league")} aria-label={`${game.state.streak || 0} günlük seri`}>
            <Flame size={18} />
            <span>{game.state.streak || 0}</span>
            <small>Seri</small>
          </button>
          <button type="button" onClick={() => navigate("/app/shop")} aria-label={`${game.state.hearts || 0} kalp`}>
            <Heart size={18} />
            <span>{game.state.hearts || 0}</span>
            <small>Kalp</small>
          </button>
          <button type="button" onClick={() => navigate("/app/shop")} aria-label={`${game.state.coins || 0} coin`}>
            <Coins size={18} />
            <span>{game.state.coins || 0}</span>
            <small>Coin</small>
          </button>
        </div>

        <button type="button" onClick={logout} aria-label="Çıkış yap" className="kk-topbar-logout button-pop">
          <LogOut size={18} />
          <span>Çıkış</span>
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
    city: game.state.city || "",
    district: game.state.district || "",
  });
  const districtOptions = turkeyLocations.find((item) => item.name === form.city)?.districts || [];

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
          city: form.city,
          district: form.district,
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
        city: form.city,
        district: form.district,
      });
      game.saveProfile({
        firstName: form.firstName.trim(),
        lastName: form.lastName.trim(),
        username,
        city: form.city,
        district: form.district,
        name: displayName,
        displayName,
        profileLink: `@${username}`,
        selectedTheme: "gunduz",
        theme: "light",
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
        className="kk-profile-trigger border-slate-200"
        onClick={() => setOpen((value) => !value)}
        ariaLabel="Profil menüsünü aç"
      />
      {open ? (
        <div className="absolute left-0 top-16 w-[min(92vw,380px)] rounded-[1.8rem] border border-[#E5E7EB] bg-[#FFFFFF] p-5 text-slate-900 shadow-xl shadow-neutral-950/10">
          <div className="flex items-center gap-3">
            <ProfilePhoto game={game} size="md" editable className="border-slate-200" />
            <div>
              <p className="text-lg font-black text-slate-900">{studentDisplayName(game.state)}</p>
              <p className="text-sm font-bold text-[#5D5953]">{game.state.email || "E-posta bekleniyor"}</p>
              <div className="mt-2">
                <PremiumBadge user={game.state} compact />
              </div>
            </div>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-2 text-sm font-black">
            <Info label="Üyelik" value={game.state.isPlus ? "KonuKazan+" : "Ücretsiz"} />
            <Info label="Günlük seri" value={`🔥 ${game.state.streak || 0}`} />
            <Info label="En uzun seri" value={`${game.state.longestStreak || 0} gün`} />
            <Info label="Son aktif gün" value={game.state.lastActiveDate || "Bugün"} />
            <Info label="XP" value={game.state.xp || 0} />
          </div>
          <form onSubmit={saveProfile} className="mt-4 space-y-2">
            <input value={form.firstName} maxLength={10} onChange={(event) => setForm({ ...form, firstName: event.target.value })} className="w-full rounded-2xl border border-[#E5E7EB] bg-white/80 p-3 font-bold text-slate-900 outline-neutral-400" placeholder="Ad" />
            <input value={form.lastName} maxLength={10} onChange={(event) => setForm({ ...form, lastName: event.target.value })} className="w-full rounded-2xl border border-[#E5E7EB] bg-white/80 p-3 font-bold text-slate-900 outline-neutral-400" placeholder="İsim" />
            <input value={form.username} maxLength={10} onChange={(event) => setForm({ ...form, username: event.target.value })} className="w-full rounded-2xl border border-[#E5E7EB] bg-white/80 p-3 font-bold text-slate-900 outline-neutral-400" placeholder="Kullanıcı adı" />
            <div className="grid grid-cols-2 gap-2">
              <select value={form.city} onChange={(event) => setForm({ ...form, city: event.target.value, district: "" })} className="w-full rounded-2xl border border-[#E5E7EB] bg-white/80 p-3 font-bold text-slate-900 outline-neutral-400">
                <option value="">İl seç</option>
                {turkeyLocations.map((item) => <option key={item.name} value={item.name}>{item.name}</option>)}
              </select>
              <select value={form.district} onChange={(event) => setForm({ ...form, district: event.target.value })} disabled={!form.city} className="w-full rounded-2xl border border-[#E5E7EB] bg-white/80 p-3 font-bold text-slate-900 outline-neutral-400 disabled:cursor-not-allowed disabled:opacity-60">
                <option value="">{form.city ? "İlçe seç" : "Önce il seç"}</option>
                {districtOptions.map((item) => <option key={item} value={item}>{item}</option>)}
              </select>
            </div>
            {message ? <p className={`rounded-2xl p-3 text-sm font-black ${message.includes("güncellendi") ? "bg-emerald-50 text-emerald-800" : "bg-rose-50 text-rose-800"}`}>{message}</p> : null}
            <button type="submit" disabled={saving} className="button-pop w-full rounded-2xl bg-indigo-600 px-4 py-3 font-black text-white shadow-xl shadow-neutral-950/15">
              {saving ? "Kaydediliyor..." : "Profili Kaydet"}
            </button>
            <button type="button" onClick={logout} className="button-pop w-full rounded-2xl border border-[#E5E7EB] bg-white/70 px-4 py-3 font-black text-rose-700 hover:bg-rose-50">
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
    <div className="rounded-2xl border border-[#E5E7EB] bg-white/65 p-3">
      <p className="text-[11px] text-[#7A756E]">{label}</p>
      <p className="mt-1 text-slate-900">{value}</p>
    </div>
  );
}

