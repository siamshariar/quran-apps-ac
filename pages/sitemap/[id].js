import { buildSitemapEntries, chunkEntries, entriesToXml, getOrigin } from "../../lib/sitemap";

// Renders nothing itself - getServerSideProps writes the XML response
// directly. Exists only to expose /sitemap/{id}.xml.
export default function SitemapChunk() {
  return null;
}

export async function getServerSideProps({ params, req, res }) {
  const id = parseInt(params.id, 10);

  if (Number.isNaN(id) || id < 0) {
    res.statusCode = 404;
    res.end();
    return { props: {} };
  }

  const entries = await buildSitemapEntries(getOrigin(req));
  const chunks = chunkEntries(entries);
  const chunk = chunks[id];

  if (!chunk) {
    res.statusCode = 404;
    res.end();
    return { props: {} };
  }

  const xml = entriesToXml(chunk);

  res.setHeader("Content-Type", "application/xml");
  res.setHeader("Cache-Control", "public, max-age=3600, stale-while-revalidate=86400");
  res.write(xml);
  res.end();

  return { props: {} };
}
