import { ArrowLeft, ArrowRight, Mail, Megaphone, Menu, Newspaper, Sparkles, X } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";
import { Logo } from "../components/ui/Logo";
import { blogCategories, blogPosts } from "../data/blogPosts";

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
              className="kk-public-menu-button button-pop grid h-11 w-11 place-items-center rounded-2xl border border-slate-200 bg-white text-blue-700 shadow-sm md:hidden"
            >
              {menuOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
            {menuOpen ? (
              <div className="kk-public-nav-menu md:hidden">
                <Link to="/app/dashboard" onClick={() => setMenuOpen(false)}>Panele Dön</Link>
                <Link to="/" onClick={() => setMenuOpen(false)}>Ana Sayfa</Link>
                <Link to="/login" onClick={() => setMenuOpen(false)}>Giriş Yap</Link>
              </div>
            ) : null}
            <Link to="/login" className="kk-blog-nav-link">Giriş Yap</Link>
            <Link to="/register" className="kk-blog-nav-cta">Ücretsiz Başla</Link>
          </div>
        </div>
      </nav>

      <section className="kk-blog-container kk-blog-hero">
        <div>
          <span className="kk-blog-kicker"><Newspaper size={16} /> KonuKazan Blog</span>
          <h1>Blog</h1>
          <p>KonuKazan’dan duyurular, günlük eğitim haberleri ve çalışma önerileri.</p>
        </div>
        <div className="kk-blog-hero-card">
          <Megaphone size={26} />
          <span>Yeni duyuru</span>
          <strong>{featured.title}</strong>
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
          <Link to="/register" className="kk-blog-card-button">
            Denemelere göz at <ArrowRight size={18} />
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
    </main>
  );
}
