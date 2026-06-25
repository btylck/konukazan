import { ArrowLeft, ArrowRight, BookOpenCheck, Download, FileText, Mail, Megaphone, Menu, Newspaper, Sparkles, X } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";
import { Logo } from "../components/ui/Logo";
import { blogCategories, blogPosts, lgs2026Resources } from "../data/blogPosts";

const contactMail = "konukazan@gmail.com";
const mailtoHref = `mailto:${contactMail}?subject=KonuKazan%20Blog%20%C4%B0leti%C5%9Fim`;

export function Blog() {
  const [menuOpen, setMenuOpen] = useState(false);
  const featured = blogPosts.find((post) => post.featured) || blogPosts[0];
  const regularPosts = blogPosts.filter((post) => post.id !== featured.id);

  return (
    <main className="kk-blog-page min-h-dvh overflow-x-hidden">
      <nav className="kk-blog-nav kk-public-header">
        <div className="kk-blog-nav-inner">
          <div className="kk-public-logo">
            <Logo />
          </div>
          <div className="kk-public-actions flex items-center gap-2">
            <Link to="/app/dashboard" className="kk-blog-back-button button-pop hidden min-h-11 items-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 text-sm font-black text-slate-700 shadow-sm md:inline-flex">
              <ArrowLeft size={17} />
              Panele Dön
            </Link>
            <button
              type="button"
              onClick={() => setMenuOpen((value) => !value)}
              aria-label="Menu"
              aria-expanded={menuOpen}
              className="kk-public-menu-button button-pop grid h-11 w-11 place-items-center rounded-2xl border border-slate-200 bg-white text-indigo-700 shadow-sm md:hidden"
            >
              {menuOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
            {menuOpen ? (
              <div className="kk-public-nav-menu md:hidden">
                <Link to="/app/dashboard" onClick={() => setMenuOpen(false)}>Panele Dön</Link>
                <Link to="/" onClick={() => setMenuOpen(false)}>Ana Sayfa</Link>
                <Link to="/hakkinda" onClick={() => setMenuOpen(false)}>Hakkında</Link>
                <Link to="/login" onClick={() => setMenuOpen(false)}>Giriş Yap</Link>
              </div>
            ) : null}
            <Link to="/hakkinda" className="kk-blog-nav-link">Hakkında</Link>
            <Link to="/login" className="kk-blog-nav-link">Giriş Yap</Link>
            <Link to="/register" className="kk-blog-nav-cta">Ücretsiz Başla</Link>
          </div>
        </div>
      </nav>

      <section className="kk-blog-container kk-blog-hero">
        <div>
          <span className="kk-blog-kicker"><Newspaper size={16} /> KonuKazan Blog</span>
          <h1>2026 LGS kaynak merkezi</h1>
          <p>Güncel LGS soru kitapçıklarını incele, ardından KonuKazan’da aynı kazanımlara bağlı mini testlerle tekrar yap.</p>
        </div>
        <div className="kk-blog-hero-card">
          <Megaphone size={26} />
          <span>Yeni duyuru</span>
          <strong>{featured.title}</strong>
        </div>
      </section>

      <section className="kk-blog-container kk-lgs-2026-panel" aria-labelledby="lgs-2026-title">
        <div className="kk-lgs-2026-copy">
          <span className="kk-blog-kicker"><BookOpenCheck size={16} /> 2026 LGS</span>
          <h2 id="lgs-2026-title">Sözel ve Sayısal A kitapçıkları hazır</h2>
          <p>PDF dosyalarını tarayıcıda açabilir veya indirebilirsin. Çalışmayı bitirdikten sonra uygulamada benzer sorularla konu tekrarına geç.</p>
          <div className="kk-lgs-2026-actions">
            <Link to="/app/tests" className="kk-blog-card-button">Benzer Soruları Çöz <ArrowRight size={18} /></Link>
            <Link to="/app/dashboard" className="kk-lgs-2026-secondary">Çalışma Planına Dön</Link>
          </div>
        </div>
        <div className="kk-lgs-2026-files">
          {lgs2026Resources.map((resource) => (
            <article key={resource.id} className={`kk-lgs-file-card is-${resource.accent}`}>
              <div className="kk-lgs-file-icon"><FileText size={24} /></div>
              <div className="min-w-0">
                <span>{resource.type}</span>
                <h3>{resource.title}</h3>
                <p>{resource.subtitle}</p>
                <small>{resource.fileName} · {resource.size}</small>
              </div>
              <div className="kk-lgs-file-actions">
                <a href={resource.href} target="_blank" rel="noreferrer">PDF’i Gör</a>
                <a href={resource.href} download><Download size={16} /> İndir</a>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="kk-blog-container kk-blog-categories" aria-label="Blog kategorileri">
        {blogCategories.map((category) => (
          <span key={category}>{category}</span>
        ))}
      </section>

      <section className="kk-blog-container kk-blog-featured">
        <article className="kk-blog-featured-card">
          <div className="kk-blog-card-meta">
            <span>{featured.category}</span>
            <span>{featured.date}</span>
            <span>{featured.readTime}</span>
          </div>
          <h2>{featured.title}</h2>
          <p>{featured.description}</p>
          <Link to={featured.id === "2026-lgs-sorulari-ve-cevaplari" ? "/app/tests" : "/register"} className="kk-blog-card-button">
            {featured.id === "2026-lgs-sorulari-ve-cevaplari" ? "Benzer Soruları Çöz" : "Denemelere göz at"} <ArrowRight size={18} />
          </Link>
        </article>
        <aside className="kk-blog-side-note">
          <Sparkles size={22} />
          <h3>Günlük çalışma akışı</h3>
          <p>Blog yazıları, duyurular ve çalışma önerileri öğrencinin günlük rotasını tamamlayan kısa rehberler olarak tutulur.</p>
        </aside>
      </section>

      <section className="kk-blog-container kk-blog-grid">
        {regularPosts.map((post) => (
          <article key={post.id} className="kk-blog-post-card">
            <div className="kk-blog-card-meta">
              <span>{post.category}</span>
              <span>{post.readTime}</span>
            </div>
            <h2>{post.title}</h2>
            <p>{post.description}</p>
            <time>{post.date}</time>
          </article>
        ))}
      </section>

      <section id="contact" className="kk-blog-container kk-blog-contact">
        <div>
          <span className="kk-blog-kicker"><Mail size={16} /> İletişim</span>
          <h2>Blog önerisi, haber paylaşımı veya iletişim için bize yaz.</h2>
          <p>{contactMail}</p>
        </div>
        <a className="kk-blog-mail-button" href={mailtoHref}>
          Mail Gönder <Mail size={18} />
        </a>
      </section>

      <footer className="kk-blog-container kk-public-founder-footer">
        <Link to="/">Ana Sayfa</Link>
        <Link to="/hakkinda">Hakkında</Link>
        <span>KonuKazan © 2026 — Kurucu ve geliştirici: Batu Yalçuk</span>
      </footer>
    </main>
  );
}
