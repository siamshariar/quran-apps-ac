import { buildSitemapEntries, chunkEntries, getOrigin } from "../lib/sitemap";

// This page renders nothing itself - getServerSideProps writes the XML
// response directly and short-circuits rendering. It only exists so
// Next.js exposes it at the literal /sitemap.xml URL.
export default function SitemapIndex() {
  return null;
}

export async function getServerSideProps({ req, res }) {
  const origin = getOrigin(req);
  const entries = await buildSitemapEntries(origin);
  const chunks = chunkEntries(entries);

  const sitemaps = chunks
    .map(
      (_, i) => `  <sitemap>
    <loc>${origin}/sitemap/${i}.xml</loc>
  </sitemap>`
    )
    .join("\n");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${sitemaps}
</sitemapindex>`;

  res.setHeader("Content-Type", "application/xml");
  res.setHeader("Cache-Control", "public, max-age=3600, stale-while-revalidate=86400");
  res.write(xml);
  res.end();

  return { props: {} };
}
