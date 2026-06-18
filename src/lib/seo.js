const SITE_URL = "https://www.konukazan.com";
const DEFAULT_OG_IMAGE = `${SITE_URL}/og-image.png?v=7`;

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
}) {
  const canonicalUrl = absoluteUrl(canonicalPath);
  const pageUrl = absoluteUrl(pathname);

  document.title = title;
  ensureMeta("description").setAttribute("content", description);
  ensureMeta("robots").setAttribute("content", robots);
  ensureMeta("og:title", "property").setAttribute("content", title);
  ensureMeta("og:description", "property").setAttribute("content", description);
  ensureMeta("og:type", "property").setAttribute("content", ogType);
  ensureMeta("og:url", "property").setAttribute("content", canonicalUrl);
  ensureMeta("og:image", "property").setAttribute("content", image);
  ensureMeta("twitter:card").setAttribute("content", "summary_large_image");
  ensureMeta("twitter:title").setAttribute("content", title);
  ensureMeta("twitter:description").setAttribute("content", description);
  ensureMeta("twitter:image").setAttribute("content", image);
  ensureMeta("twitter:url").setAttribute("content", canonicalUrl);
  ensureCanonical().setAttribute("href", canonicalUrl);

  return { canonicalUrl, pageUrl };
}

export { DEFAULT_OG_IMAGE, SITE_URL };
