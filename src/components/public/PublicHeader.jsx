import { ClerkLoaded, ClerkLoading, SignedIn, SignedOut, UserButton } from "@clerk/clerk-react";
import { ArrowRight, Menu, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { clerkAuthReady, hasAuthSession } from "../../lib/supabaseAuth";
import { Logo } from "../ui/Logo";

const publicLinks = [
  { label: "Ana Sayfa", to: "/", end: true },
  { label: "Özellikler", to: "/#features" },
  { label: "Derslit", to: "/#derslit" },
  { label: "Bloglar", to: "/bloglar" },
  { label: "Hakkında", to: "/hakkinda" },
];

export function PublicHeader() {
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);
  const menuButtonRef = useRef(null);

  useEffect(() => {
    if (!menuOpen) return undefined;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const focusable = menuRef.current?.querySelectorAll('a[href], button:not([disabled])') || [];
    focusable[0]?.focus();

    function onKeyDown(event) {
      if (event.key === "Escape") {
        setMenuOpen(false);
        menuButtonRef.current?.focus();
        return;
      }
      if (event.key !== "Tab" || !focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }

    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [menuOpen]);

  function handleAnchorClick(event, to) {
    setMenuOpen(false);
    if (!to.startsWith("/#") || location.pathname !== "/") return;
    event.preventDefault();
    document.querySelector(to.slice(1))?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  return (
    <header className="kk-public-header">
      <div className="kk-public-header-inner">
        <Link to="/" className="kk-public-brand" aria-label="KonuKazan ana sayfası">
          <Logo />
        </Link>

        <nav className="kk-public-navigation" aria-label="Ana navigasyon">
          {publicLinks.map((item) => (
            <NavLink
              key={item.label}
              to={item.to}
              end={item.end}
              onClick={(event) => handleAnchorClick(event, item.to)}
              className={({ isActive }) => `kk-public-nav-link ${isActive && !item.to.startsWith("/#") ? "is-active" : ""}`}
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="kk-public-header-actions">
          <PublicAuthAction />
          <button
            ref={menuButtonRef}
            type="button"
            className="kk-public-menu-button"
            aria-label={menuOpen ? "Menüyü kapat" : "Menüyü aç"}
            aria-expanded={menuOpen}
            aria-controls="public-mobile-menu"
            onClick={() => setMenuOpen((value) => !value)}
          >
            {menuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>

      {menuOpen ? (
        <div className="kk-public-mobile-layer" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && setMenuOpen(false)}>
          <nav ref={menuRef} id="public-mobile-menu" className="kk-public-mobile-menu" aria-label="Mobil navigasyon">
            <span>Menü</span>
            {publicLinks.map((item) => (
              <NavLink
                key={item.label}
                to={item.to}
                end={item.end}
                onClick={(event) => handleAnchorClick(event, item.to)}
                className={({ isActive }) => isActive && !item.to.startsWith("/#") ? "is-active" : ""}
              >
                {item.label}<ArrowRight size={18} />
              </NavLink>
            ))}
          </nav>
        </div>
      ) : null}
    </header>
  );
}

function PublicAuthAction() {
  const signIn = <Link to="/sign-in" className="kk-public-sign-in">Giriş Yap</Link>;
  const dashboard = <Link to="/app/dashboard" className="kk-public-dashboard-link">Panele Git <ArrowRight size={16} /></Link>;

  if (!clerkAuthReady) return hasAuthSession() ? dashboard : signIn;

  return (
    <>
      <ClerkLoading><span className="kk-public-auth-skeleton" aria-hidden="true" /></ClerkLoading>
      <ClerkLoaded>
        <SignedOut>{signIn}</SignedOut>
        <SignedIn>
          {dashboard}
          <UserButton afterSignOutUrl="/" />
        </SignedIn>
      </ClerkLoaded>
    </>
  );
}
