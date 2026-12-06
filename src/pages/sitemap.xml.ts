import type { APIRoute } from 'astro';
import { langs, routes, href, type RouteKey } from '../i18n';

export const GET: APIRoute = ({ site }) => {
  const keys = (Object.keys(routes) as RouteKey[]).filter((k) => k !== 'thanks');
  const urls = keys.flatMap((key) =>
    langs.map((lang) => {
      const alts = langs
        .map((l) => `<xhtml:link rel="alternate" hreflang="${l}" href="${new URL(href(l, key), site)}"/>`)
        .join('');
      return `<url><loc>${new URL(href(lang, key), site)}</loc>${alts}</url>`;
    }),
  );
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">${urls.join('')}</urlset>`;
  return new Response(xml, { headers: { 'Content-Type': 'application/xml' } });
};
