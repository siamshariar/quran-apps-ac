import { getOrigin } from "../lib/sitemap";

// Renders nothing itself - getServerSideProps writes the response directly.
// This replaces a static public/robots.txt, which hardcoded a single
// domain (quran.vn) even though this codebase is deployed under ~90
// different domains, one per NEXT_PUBLIC_LOCALIZATION_CODE (see
// metaMapping in lib/config.js). getOrigin() resolves the right domain
// for whichever instance/port is actually running, so robots.txt now does
// too (in dev, from the request's Host header - not a hardcoded port).
export default function Robots() {
  return null;
}

export async function getServerSideProps({ req, res }) {
  const origin = getOrigin(req);
  const body = `User-agent: *
Allow: /

Host: ${origin}

Sitemap: ${origin}/sitemap.xml
`;

  res.setHeader("Content-Type", "text/plain");
  res.setHeader("Cache-Control", "public, max-age=3600, stale-while-revalidate=86400");
  res.write(body);
  res.end();

  return { props: {} };
}
