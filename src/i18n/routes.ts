export const langs = ['nl', 'en'] as const;
export type Lang = (typeof langs)[number];
export const defaultLang: Lang = 'nl';

/** Every page, with its localized slug. The language switch maps a page to its twin by key. */
export const routes = {
  home: { nl: '', en: '' },
  sell: { nl: 'verkopen', en: 'sell' },
  how: { nl: 'werkwijze', en: 'how-it-works' },
  about: { nl: 'over-ons', en: 'about-us' },
  faq: { nl: 'veelgestelde-vragen', en: 'faq' },
  contact: { nl: 'contact', en: 'contact' },
  privacy: { nl: 'privacy', en: 'privacy' },
  imprint: { nl: 'impressum', en: 'imprint' },
  thanks: { nl: 'bedankt', en: 'thank-you' },
} as const satisfies Record<string, Record<Lang, string>>;

export type RouteKey = keyof typeof routes;

const base = import.meta.env.BASE_URL.replace(/\/$/, '');

/** Site-relative URL for a page in a language, e.g. href('en', 'sell') → /huurbaken-website/en/sell/ */
export function href(lang: Lang, key: RouteKey, hash = ''): string {
  const slug = routes[key][lang];
  return `${base}/${lang}/${slug ? `${slug}/` : ''}${hash}`;
}

/** URL of a static asset in /public. */
export function asset(path: string): string {
  return `${base}/${path.replace(/^\//, '')}`;
}
