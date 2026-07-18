import { mkdir, readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";
import {
  DEFAULT_OG_IMAGE,
  SITE_NAME,
  absolutePublicUrl,
  createPageStructuredData,
  publicSeoRoutes,
} from "../src/config/publicSeo.js";
import { blogPosts } from "../src/data/blogPosts.js";

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const distRoot = path.join(projectRoot, "dist");
const template = await readFile(path.join(distRoot, "index.html"), "utf8");

function escapeHtml(value = "") {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function replaceMeta(html, attribute, key, content) {
  const expression = new RegExp(`<meta\\s+${attribute}=["']${key}["'][\\s\\S]*?\\/?>`, "i");
  const tag = `<meta ${attribute}="${key}" content="${escapeHtml(content)}" />`;
  return expression.test(html) ? html.replace(expression, tag) : html.replace("</head>", `  ${tag}\n  </head>`);
}

function replaceLink(html, rel, href) {
  const expression = new RegExp(`<link\\s+rel=["']${rel}["'][^>]*>`, "i");
  const tag = `<link rel="${rel}" href="${escapeHtml(href)}" />`;
  return expression.test(html) ? html.replace(expression, tag) : html.replace("</head>", `  ${tag}\n  </head>`);
}

function navMarkup() {
  return `<nav aria-label="Genel"><a href="/">KonuKazan</a><a href="/bloglar">LGS kaynakları</a><a href="/obp-hesaplama">OBP hesaplama</a><a href="/hakkinda">Hakkımızda</a></nav>`;
}

function blogListMarkup() {
  return `<section><h2>Son LGS rehberleri</h2><ul>${blogPosts.map((post) => `<li><a href="/bloglar/${post.id}">${escapeHtml(post.title)}</a><p>${escapeHtml(post.description)}</p></li>`).join("")}</ul></section>`;
}

function routeBody(route) {
  const intro = `<header><p class="seo-kicker">${escapeHtml(SITE_NAME)} · LGS çalışma platformu</p><h1>${escapeHtml(route.heading)}</h1><p>${escapeHtml(route.summary)}</p></header>`;

  if (route.post) {
    const sections = route.post.sections.map((section) => `<section><h2>${escapeHtml(section.heading)}</h2>${section.paragraphs.map((paragraph) => `<p>${escapeHtml(paragraph)}</p>`).join("")}</section>`).join("");
    return `${intro}<p><time datetime="${route.post.publishedAt}">${escapeHtml(route.post.date)}</time> · ${escapeHtml(route.post.readTime)} okuma</p>${sections}<p><a href="/bloglar">Tüm KonuKazan yazılarına dön</a></p>`;
  }

  if (route.pathname === "/") {
    return `${intro}<section><h2>LGS hazırlığını tek rotada topla</h2><p>8. sınıf konu anlatımları, mini testler, yanlış analizi, ilerleme takibi ve Derslit önerileri aynı çalışma akışında buluşur.</p><ul><li>Konu anlatımıyla kısa tekrar</li><li>Kazanıma bağlı mini testler</li><li>Yanlışlara göre günlük çalışma rotası</li><li>Türkçe, Matematik, Fen Bilimleri, T.C. İnkılap Tarihi ve İngilizce</li></ul></section>${blogListMarkup()}`;
  }

  if (route.pathname === "/bloglar") return `${intro}${blogListMarkup()}`;
  if (route.pathname === "/obp-hesaplama") return `${intro}<section><h2>OBP nasıl hesaplanır?</h2><p>Ortaokul başarı puanı için 6, 7 ve 8. sınıf yıl sonu başarı puanları kullanılır. KonuKazan hesaplama aracı sonucu görünür hale getirirken tercih listenizi düzenlemenize yardımcı olur.</p></section>`;
  return `${intro}<section><h2>Batu Yalçuk kimdir?</h2><p>Batu Yalçuk, LGS odaklı eğitim platformu KonuKazan'ın kurucusu ve geliştiricisidir. Platformun ürün fikrini, öğrenci deneyimini ve yazılımını geliştirmektedir.</p></section><section><h2>Öğrencinin bir sonraki adımını netleştirmek</h2><p>Batu Yalçuk tarafından geliştirilen KonuKazan, LGS hazırlığını anlaşılır, ölçülebilir ve sürdürülebilir hale getirmeyi amaçlar.</p></section>`;
}

function prerenderMarkup(route) {
  return `<div id="root"><div class="seo-prerender">${navMarkup()}<main>${routeBody(route)}</main><footer><p>© 2026 KonuKazan · Batu Yalçuk tarafından geliştirilmiştir.</p></footer></div></div>`;
}

function renderRoute(route) {
  const canonicalUrl = absolutePublicUrl(route.pathname);
  let html = template.replace(/<title>[\s\S]*?<\/title>/i, `<title>${escapeHtml(route.title)}</title>`);
  html = replaceMeta(html, "name", "description", route.description);
  html = replaceMeta(html, "name", "robots", "index,follow,max-image-preview:large");
  html = replaceMeta(html, "property", "og:title", route.title);
  html = replaceMeta(html, "property", "og:description", route.description);
  html = replaceMeta(html, "property", "og:type", route.schemaType === "BlogPosting" ? "article" : "website");
  html = replaceMeta(html, "property", "og:site_name", SITE_NAME);
  html = replaceMeta(html, "property", "og:url", canonicalUrl);
  html = replaceMeta(html, "property", "og:image", DEFAULT_OG_IMAGE);
  html = replaceMeta(html, "name", "twitter:title", route.title);
  html = replaceMeta(html, "name", "twitter:description", route.description);
  html = replaceMeta(html, "name", "twitter:url", canonicalUrl);
  html = replaceLink(html, "canonical", canonicalUrl);

  if (route.post) html = replaceMeta(html, "property", "article:published_time", route.post.publishedAt);

  const schema = JSON.stringify(createPageStructuredData(route)).replaceAll("<", "\\u003c");
  html = html.replace("</head>", `    <script type="application/ld+json" data-konukazan-page-schema>${schema}</script>\n    <style data-seo-prerender-style>.seo-prerender{max-width:920px;margin:auto;padding:32px 20px;font:16px/1.65 system-ui,sans-serif;color:#13213a}.seo-prerender nav{display:flex;flex-wrap:wrap;gap:18px;margin-bottom:56px}.seo-prerender a{color:#2845c7}.seo-prerender h1{font-size:clamp(2.2rem,7vw,4.8rem);line-height:1;letter-spacing:-.05em}.seo-prerender h2{margin-top:2.5rem}.seo-prerender li{margin:1rem 0}.seo-kicker{font-weight:800;text-transform:uppercase;letter-spacing:.08em}.seo-prerender footer{margin-top:64px;border-top:1px solid #dce3ec}</style>\n  </head>`);
  html = html.replace(/<div id="root">[\s\S]*?<\/div>\s*<\/body>/i, `${prerenderMarkup(route)}\n  </body>`);
  return html;
}

for (const route of publicSeoRoutes) {
  const outputFile = route.pathname === "/"
    ? path.join(distRoot, "index.html")
    : path.join(distRoot, route.pathname.slice(1), "index.html");
  await mkdir(path.dirname(outputFile), { recursive: true });
  await writeFile(outputFile, renderRoute(route), "utf8");
}

let noindexShell = template.replace(/<title>[\s\S]*?<\/title>/i, "<title>KonuKazan Uygulaması</title>");
noindexShell = replaceMeta(noindexShell, "name", "description", "KonuKazan öğrenci uygulaması ve hesap alanı.");
noindexShell = replaceMeta(noindexShell, "name", "robots", "noindex,nofollow");
noindexShell = replaceMeta(noindexShell, "property", "og:title", "KonuKazan Uygulaması");
noindexShell = replaceMeta(noindexShell, "property", "og:description", "KonuKazan öğrenci uygulaması ve hesap alanı.");
await writeFile(path.join(distRoot, "noindex.html"), noindexShell, "utf8");

console.log(`Pre-rendered ${publicSeoRoutes.length} public routes and a protected noindex shell.`);
