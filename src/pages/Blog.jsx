import { ArrowRight, BookOpenCheck, Download, FileText, Mail, Megaphone, Newspaper, Sparkles } from "lucide-react";
import { Link } from "react-router-dom";
import { PublicFooter } from "../components/public/PublicFooter";
import { PublicHeader } from "../components/public/PublicHeader";
import { blogCategories, blogPosts, lgs2026Resources } from "../data/blogPosts";

const contactMail = "konukazan@gmail.com";
const mailtoHref = `mailto:${contactMail}?subject=KonuKazan%20Blog%20%C4%B0leti%C5%9Fim`;

export function Blog() {
  const featured = blogPosts.find((post) => post.featured) || blogPosts[0];
  const regularPosts = blogPosts.filter((post) => post.id !== featured.id);

  return (
    <>
      <PublicHeader />
      <main className="kk-blog-page min-h-dvh overflow-x-hidden">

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

      </main>
      <PublicFooter />
    </>
  );
}
