// Shared data builder for the dynamic sitemap routes (pages/sitemap.xml.js,
// pages/sitemap/[id].xml.js). Kept out of lib/config.js since this reaches
// out to the live API (translations actually seeded in the DB) rather than
// the static translationData/metaMapping tables, which list far more codes
// than the DB currently has data for.
import { server, config, getRoutePrefix, isFirstTranslation } from "./config";
import chapters from "../data/chapters";

const apiBaseUrl = config.apiBaseUrl;
const localizationCode = config.localizationCode;

export const SITEMAP_CHUNK_SIZE = 45000;

// `server` from lib/config.js hardcodes http://localhost:3000 for any dev
// instance, regardless of the port it's actually running on. Sitemap/robots
// URLs need to match the real request, so derive the origin from it in dev
// and only fall back to the configured `server` (correct per-domain in
// production - see metaMapping) when there's no request to read.
export function getOrigin(req) {
  if (process.env.NODE_ENV === "production") {
    return server;
  }
  if (req?.headers?.host) {
    const proto = req.headers["x-forwarded-proto"] || "http";
    return `${proto}://${req.headers.host}`;
  }
  return server;
}

const STATIC_PAGES = [
  { path: "/", priority: 1.0, changefreq: "daily" },
  { path: "/about", priority: 0.5, changefreq: "monthly" },
  { path: "/about-quran", priority: 0.5, changefreq: "monthly" },
  { path: "/contact", priority: 0.3, changefreq: "yearly" },
  { path: "/download", priority: 0.4, changefreq: "monthly" },
  { path: "/grateful", priority: 0.3, changefreq: "yearly" },
  { path: "/install-app", priority: 0.3, changefreq: "yearly" },
  { path: "/is-quran-god-word", priority: 0.5, changefreq: "monthly" },
  { path: "/names-of-allah", priority: 0.6, changefreq: "monthly" },
  { path: "/privacy-policy", priority: 0.2, changefreq: "yearly" },
  { path: "/sadaqa", priority: 0.3, changefreq: "yearly" },
  { path: "/search", priority: 0.5, changefreq: "monthly" },
  { path: "/support", priority: 0.3, changefreq: "yearly" },
  { path: "/what-is-quran", priority: 0.5, changefreq: "monthly" },
  { path: "/why-should-read-the-quran", priority: 0.5, changefreq: "monthly" },
  { path: "/multi-translation", priority: 0.6, changefreq: "weekly" },
];

async function fetchJson(url) {
  try {
    const res = await fetch(url);
    if (!res.ok) return null;
    return await res.json();
  } catch (error) {
    console.error(`[sitemap] Failed to fetch ${url}:`, error.message);
    return null;
  }
}

// Only translation codes that (a) actually have data seeded in the DB and
// (b) have a dedicated URL prefix (see getRoutePrefix) produce a real,
// distinct page. Codes outside routeMapping fall back to the same
// /chapters/{slug} URL as the default translation, so including them here
// would just emit duplicate URLs.
async function getSeededTranslationCodes() {
  const data = await fetchJson(`${apiBaseUrl}/search/translations`);
  const list = data?.translations || [];
  return list
    .filter((t) => t.verses_count > 0)
    .map((t) => t.code)
    .filter((code) => getRoutePrefix(code) && !isFirstTranslation(code));
}

async function getSubjectiveSlugs() {
  const data = await fetchJson(`${apiBaseUrl}/subjective/localizations/${localizationCode}?type=2`);
  if (!Array.isArray(data)) return [];
  return data.map((s) => s.slug).filter(Boolean);
}

// Builds the full, ordered list of sitemap entries. Order matters: it's what
// keeps chunk boundaries (and therefore /sitemap/{id}.xml URLs) stable
// between requests as long as the underlying data hasn't changed.
export async function buildSitemapEntries(origin = server) {
  const now = new Date().toISOString();
  const entries = [];

  for (const page of STATIC_PAGES) {
    entries.push({
      loc: `${origin}${page.path}`,
      lastmod: now,
      changefreq: page.changefreq,
      priority: page.priority,
    });
  }

  // Canonical chapter pages (default translation) - highest priority content
  for (const chapter of chapters) {
    entries.push({
      loc: `${origin}/chapters/${chapter.slug}`,
      lastmod: now,
      changefreq: "weekly",
      priority: 0.9,
    });
    entries.push({
      loc: `${origin}/multi-translation/chapters/${chapter.slug}`,
      lastmod: now,
      changefreq: "weekly",
      priority: 0.6,
    });
  }

  const subjectiveSlugs = await getSubjectiveSlugs();
  for (const slug of subjectiveSlugs) {
    entries.push({
      loc: `${origin}/subjective/${slug}`,
      lastmod: now,
      changefreq: "monthly",
      priority: 0.6,
    });
  }

  // Translation-variant chapter pages - one per (chapter, seeded translation)
  const translationCodes = await getSeededTranslationCodes();
  for (const code of translationCodes) {
    for (const chapter of chapters) {
      entries.push({
        loc: `${origin}/${code}/chapters/${chapter.slug}`,
        lastmod: now,
        changefreq: "weekly",
        priority: 0.5,
      });
    }
  }

  return entries;
}

export function chunkEntries(entries, chunkSize = SITEMAP_CHUNK_SIZE) {
  const chunks = [];
  for (let i = 0; i < entries.length; i += chunkSize) {
    chunks.push(entries.slice(i, i + chunkSize));
  }
  return chunks.length > 0 ? chunks : [[]];
}

export function entriesToXml(entries) {
  const urls = entries
    .map(
      (e) => `  <url>
    <loc>${e.loc}</loc>
    <lastmod>${e.lastmod}</lastmod>
    <changefreq>${e.changefreq}</changefreq>
    <priority>${e.priority}</priority>
  </url>`
    )
    .join("\n");

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls}
</urlset>`;
}
