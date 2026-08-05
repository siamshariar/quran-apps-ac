const slug = "1-al-fatihah";

module.exports = {
  async redirects() {
    return [
      {
        source: "/chapters",
        destination: `/chapters/${slug}`,
        permanent: true,
      },
    ];
  },
  async rewrites() {
    return [
      {
        // Public sitemap URLs keep the .xml suffix (/sitemap/0.xml); Next.js
        // pages-router dynamic files can't mix a bracket segment with a
        // literal extension ([id].xml.js isn't recognized as a page), so the
        // actual page lives at /sitemap/[id].
        source: "/sitemap/:id.xml",
        destination: "/sitemap/:id",
      },
    ];
  },
};
