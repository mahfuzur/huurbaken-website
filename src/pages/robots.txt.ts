import type { APIRoute } from 'astro';

export const GET: APIRoute = ({ site }) => {
  const sitemap = new URL(`${import.meta.env.BASE_URL.replace(/\/$/, '')}/sitemap.xml`, site);
  return new Response(
    [
      '# Note: GitHub Pages project sites cannot serve /robots.txt at the host root;',
      `# crawlers read ${new URL('/robots.txt', site)} instead. This file takes`,
      '# effect if the site moves to its own domain.',
      'User-agent: *',
      'Allow: /',
      `Sitemap: ${sitemap}`,
      '',
    ].join('\n'),
  );
};
