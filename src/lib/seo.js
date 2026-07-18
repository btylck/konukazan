import { DEFAULT_OG_IMAGE, SITE_NAME, SITE_URL } from "../config/publicSeo";

function ensureMeta(name, attribute = "name") {
  let tag = document.head.querySelector(`meta[${attribute}="${name}"]`);
  if (!tag) {
    tag = document.createElement("meta");
    tag.setAttribute(attribute, name);
    document.head.appendChild(tag);
  }
  return tag;
}

function ensureCanonical() {
  let link = document.head.querySelector('link[rel="canonical"]');
  if (!link) {
    link = document.createElement("link");
    link.setAttribute("rel", "canonical");
    document.head.appendChild(link);
  }
  return link;
}

function ensureStructuredData() {
  let script = document.head.querySelector('script[data-konukazan-page-schema]');
  if (!script) {
    script = document.createElement("script");
    script.type = "application/ld+json";
    script.dataset.konukazanPageSchema = "true";
    document.head.appendChild(script);
  }
  return script;
}

export function absoluteUrl(pathname = "/") {
  const normalizedPath = pathname.startsWith("/") ? pathname : `/${pathname}`;
  return new URL(normalizedPath, SITE_URL).toString();
}

export function applySeo({
  title,
  description,
  pathname = "/",
  canonicalPath = pathname,
  robots = "index,follow,max-image-preview:large",
  ogType = "website",
  image = DEFAULT_OG_IMAGE,
  structuredData = null,
  publishedTime = null,
}) {
  const canonicalUrl = absoluteUrl(canonicalPath);
  const pageUrl = absoluteUrl(pathname);

  document.title = title;
  ensureMeta("description").setAttribute("content", description);
  ensureMeta("robots").setAttribute("content", robots);
  ensureMeta("og:title", "property").setAttribute("content", title);
  ensureMeta("og:description", "property").setAttribute("content", description);
  ensureMeta("og:type", "property").setAttribute("content", ogType);
  ensureMeta("og:site_name", "property").setAttribute("content", SITE_NAME);
  ensureMeta("og:url", "property").setAttribute("content", canonicalUrl);
  ensureMeta("og:image", "property").setAttribute("content", image);
  ensureMeta("twitter:card").setAttribute("content", "summary_large_image");
  ensureMeta("twitter:title").setAttribute("content", title);
  ensureMeta("twitter:description").setAttribute("content", description);
  ensureMeta("twitter:image").setAttribute("content", image);
  ensureMeta("twitter:url").setAttribute("content", canonicalUrl);
  ensureCanonical().setAttribute("href", canonicalUrl);

  const publishedMeta = document.head.querySelector('meta[property="article:published_time"]');
  if (publishedTime) {
    ensureMeta("article:published_time", "property").setAttribute("content", publishedTime);
  } else if (publishedMeta) {
    publishedMeta.remove();
  }

  const schemaScript = document.head.querySelector('script[data-konukazan-page-schema]');
  if (structuredData) {
    ensureStructuredData().textContent = JSON.stringify(structuredData);
  } else if (schemaScript) {
    schemaScript.remove();
  }

  return { canonicalUrl, pageUrl };
}

export { DEFAULT_OG_IMAGE, SITE_URL };
