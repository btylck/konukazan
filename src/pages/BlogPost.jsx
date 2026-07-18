import { ArrowLeft, ArrowRight, Clock3, Newspaper } from "lucide-react";
import { Link, Navigate, useParams } from "react-router-dom";
import { PublicFooter } from "../components/public/PublicFooter";
import { PublicHeader } from "../components/public/PublicHeader";
import { blogPosts, lgs2026Resources } from "../data/blogPosts";

export function BlogPost() {
  const { slug } = useParams();
  const post = blogPosts.find((item) => item.id === slug);

  if (!post) return <Navigate to="/bloglar" replace />;

  const resources = (post.resources || [])
    .map((resourceId) => lgs2026Resources.find((resource) => resource.id === resourceId))
    .filter(Boolean);

  return (
    <>
      <PublicHeader />
      <main className="kk-article-page">
        <article className="kk-article-shell">
          <Link className="kk-article-back" to="/bloglar"><ArrowLeft size={17} /> Tüm yazılar</Link>
          <header className="kk-article-header">
            <span><Newspaper size={16} /> {post.category}</span>
            <h1>{post.title}</h1>
            <p>{post.description}</p>
            <div><time dateTime={post.publishedAt}>{post.date}</time><span><Clock3 size={15} /> {post.readTime} okuma</span></div>
          </header>

          <div className="kk-article-body">
            {post.sections.map((section) => (
              <section key={section.heading}>
                <h2>{section.heading}</h2>
                {section.paragraphs.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
              </section>
            ))}
          </div>

          {resources.length > 0 ? (
            <aside className="kk-article-resources" aria-label="İlgili LGS kaynakları">
              <h2>2026 LGS kitapçıkları</h2>
              {resources.map((resource) => (
                <a key={resource.id} href={resource.href} target="_blank" rel="noreferrer">
                  <span><strong>{resource.title}</strong><small>{resource.subtitle}</small></span>
                  <ArrowRight size={18} />
                </a>
              ))}
            </aside>
          ) : null}

          <aside className="kk-article-cta">
            <div><span>Çalışma rotana devam et</span><h2>Okuduğunu mini testlerle pekiştir.</h2></div>
            <Link to="/register">KonuKazan'ı dene <ArrowRight size={18} /></Link>
          </aside>
        </article>
      </main>
      <PublicFooter />
    </>
  );
}
