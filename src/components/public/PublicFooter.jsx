import { Link } from "react-router-dom";
import { Logo } from "../ui/Logo";

export function PublicFooter() {
  return (
    <footer className="kk-public-footer">
      <div className="kk-public-footer-inner">
        <div>
          <Logo />
          <p>Konu anlatımları, mini testler, yanlış analizi ve sakin bir günlük çalışma rotası.</p>
        </div>
        <nav aria-label="Alt navigasyon">
          <Link to="/">Ana Sayfa</Link>
          <Link to="/hakkinda">Hakkında</Link>
          <Link to="/bloglar">Bloglar</Link>
          <Link to="/sign-in">Giriş Yap</Link>
        </nav>
        <small>KonuKazan © 2026 — Batu Yalçuk tarafından geliştirilmiştir.</small>
      </div>
    </footer>
  );
}
