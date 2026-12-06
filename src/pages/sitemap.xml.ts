import type { APIRoute } from 'astro';
import { langs, routes, href, type RouteKey } from '../i18n';

// Every page is listed once per language, each entry carrying its full set of
// hreflang alternates. x-default: the home page's is the site root (the
// language picker); other pages have no neutral version, so theirs is Dutch,
// the default language, as in the layout's <link rel="alternate">.
export const GET: APIRoute = ({ site }) => {
  const lastmod = new Date().toISOString().slice(0, 10); // build date
  const abs = (path: string) => new URL(path, site).href;
  const root = abs(import.meta.env.BASE_URL);
  const keys = (Object.keys(routes) as RouteKey[]).filter((k) => k !== 'thanks');
  const urls = keys.flatMap((key) => {
    const alts =
      langs.map((l) => `<xhtml:link rel="alternate" hreflang="${l}" href="${abs(href(l, key))}"/>`).join('') +
      `<xhtml:link rel="alternate" hreflang="x-default" href="${key === 'home' ? root : abs(href('nl', key))}"/>`;
    return langs.map((lang) => `<url><loc>${abs(href(lang, key))}</loc><lastmod>${lastmod}</lastmod>${alts}</url>`);
  });
  // The root language picker is indexable and is the home page's x-default,
  // so it is listed too, with the same alternates as the home pages.
  const homeAlts =
    langs.map((l) => `<xhtml:link rel="alternate" hreflang="${l}" href="${abs(href(l, 'home'))}"/>`).join('') +
    `<xhtml:link rel="alternate" hreflang="x-default" href="${root}"/>`;
  urls.unshift(`<url><loc>${root}</loc><lastmod>${lastmod}</lastmod>${homeAlts}</url>`);
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${urls.join('\n')}
</urlset>`;
  return new Response(xml, { headers: { 'Content-Type': 'application/xml' } });
};
