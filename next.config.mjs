// Plain JavaScript on purpose: some hosts (like ours, on an older Linux) can't run Next's native
// compiler, and then Next can't load a next.config.ts. A .mjs config needs no compiling.

/** @type {import('next').NextConfig} */
const nextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  // These are sections of the landing page, so old links go there.
  redirects() {
    return [
      { source: "/about", destination: "/#about", permanent: false },
      { source: "/how-we-work", destination: "/#how-we-work", permanent: false },
      { source: "/industries", destination: "/#industries", permanent: false },
      // The industry detail pages were retired; each industry now lives in the home page section.
      { source: "/industries/:slug", destination: "/#:slug", permanent: true },
      { source: "/testimonials", destination: "/#testimonials", permanent: false },
      { source: "/portfolio", destination: "/case-studies", permanent: true },
      // The sitemap lives at /sitemap.xml; /sitemap is a friendly address for it.
      { source: "/sitemap", destination: "/sitemap.xml", permanent: true },
    ];
  },
};

export default nextConfig;
