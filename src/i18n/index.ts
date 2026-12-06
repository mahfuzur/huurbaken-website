import en, { type Dict } from './en';
import nl from './nl';
import type { Lang } from './routes';

const dicts: Record<Lang, Dict> = { nl, en };

export const t = (lang: Lang): Dict => dicts[lang];

/** Replace {name} placeholders. */
export const fmt = (s: string, vars: Record<string, string | number>): string =>
  s.replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? `{${k}}`));

export * from './routes';
export type { Dict };
