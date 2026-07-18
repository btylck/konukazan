import { writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { absolutePublicUrl, publicSeoRoutes } from "../src/config/publicSeo.js";

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

function escapeXml(value) {
  return value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
}

const urls = publicSeoRoutes.map((route) => {
  const lastmod = route.post?.publishedAt ? `\n    <lastmod>${route.post.publishedAt}</lastmod>` : "";
  return `  <url>\n    <loc>${escapeXml(absolutePublicUrl(route.pathname))}</loc>${lastmod}\n    <changefreq>${route.changefreq}</changefreq>\n    <priority>${route.priority}</priority>\n  </url>`;
});

const sitemap = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join("\n")}\n</urlset>\n`;
await writeFile(path.join(projectRoot, "public", "sitemap.xml"), sitemap, "utf8");
console.log(`SEO sitemap generated with ${publicSeoRoutes.length} public URLs.`);
