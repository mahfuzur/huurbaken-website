// Two-step lead form: validation, step navigation, prefill from the quick form,
// and submission (Web3Forms when a key is configured, otherwise demo mode).
// Nothing the owner types is stored in the browser.

declare global {
  interface Window {
    lenis?: {
      scrollTo(target: number | string | HTMLElement, options?: { offset?: number; immediate?: boolean }): void;
      stop(): void;
      start(): void;
    };
  }
}

type Msgs = Record<string, string>;
type Validator = (form: HTMLFormElement, m: Msgs) => string;
interface MailDict {
  subject: string;
  intro: string;
  notGiven: string;
  perMonth: string;
  ackValue: string;
  languages: Record<string, string>;
  countries: Record<string, string>;
  labels: Record<string, string>;
  types: Record<string, string>;
  timings: Record<string, string>;
  contactPrefs: Record<string, string>;
}
interface MailData { en: MailDict; page: MailDict; to: string }

const SEND_TIMEOUT_MS = 12_000;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE = /^\+?[0-9 ()./-]{7,20}$/;
const POSTCODE_DE = /^\d{5}$/;
const POSTCODE_NL = /^([1-9]\d{3})\s?([A-Za-z]{2})$/;

const field = (form: HTMLFormElement, name: string) =>
  form.elements.namedItem(name) as HTMLInputElement | null;
const val = (form: HTMLFormElement, name: string) => (field(form, name)?.value ?? '').trim();
const radio = (form: HTMLFormElement, name: string) =>
  form.querySelector<HTMLInputElement>(`input[name="${name}"]:checked`)?.value ?? '';

/** The country follows from the postcode format: 5 digits is German, 1234 AB is Dutch. */
export function parsePostcode(raw: string): { country: 'DE' | 'NL'; postcode: string } | null {
  const v = raw.trim();
  if (POSTCODE_DE.test(v)) return { country: 'DE', postcode: v };
  const nl = v.match(POSTCODE_NL);
  if (nl) return { country: 'NL', postcode: `${nl[1]} ${nl[2].toUpperCase()}` };
  return null;
}

/**
 * Euros as the page language writes them: English "1,250", "1,250.50" or
 * "1250"; Dutch "1.250", "1.250,50" or "1250". Spaces and a euro sign are
 * ignored. Returns null if it is not an amount in that notation, so "1.250"
 * on the English page is rejected rather than read as €1.25.
 */
export function parseRent(raw: string, lang: string): number | null {
  const [group, decimal] = lang === 'nl' ? ['.', ','] : [',', '.'];
  const v = raw.replace(/[\s\u00a0\u202f]/g, '').replace(/^€|€$/g, '');
  const g = `\\${group}`;
  const d = `\\${decimal}`;
  const amount = new RegExp(`^(\\d{1,9}|\\d{1,3}(${g}\\d{3}){1,2})(${d}\\d{1,2})?$`);
  if (!amount.test(v)) return null;
  return Number(v.split(group).join('').replace(decimal, '.'));
}

/** "€ 1,250 / month", "€ 1.250,50 / maand": cents only when there are any. */
const formatRent = (n: number, locale: string, perMonth: string) =>
  `€ ${new Intl.NumberFormat(locale, { minimumFractionDigits: Number.isInteger(n) ? 0 : 2, maximumFractionDigits: 2 }).format(n)} / ${perMonth}`;

const contactPref = (form: HTMLFormElement) => (radio(form, 'contactPref') === 'email' ? 'email' : 'phone');

const rules: Record<string, Validator> = {
  type: (f, m) => (radio(f, 'type') ? '' : m.choose),
  postcode: (f, m) => (!val(f, 'postcode') ? m.required : parsePostcode(val(f, 'postcode')) ? '' : m.postcode),
  units: (f, m) => {
    const n = Number(val(f, 'units'));
    return val(f, 'units') && Number.isInteger(n) && n >= 1 && n <= 999 ? '' : m.units;
  },
  rent: (f, m) => (!val(f, 'rent') || parseRent(val(f, 'rent'), f.dataset.lang ?? 'en') !== null ? '' : m.rent),
  name: (f, m) => (val(f, 'name').length >= 2 ? '' : m.name),
  email: (f, m) => {
    const v = val(f, 'email');
    return !v ? m.required : EMAIL.test(v) ? '' : m.email;
  },
  phone: (f, m) => {
    const v = val(f, 'phone');
    return !v ? m.required : PHONE.test(v) && v.replace(/\D/g, '').length >= 7 ? '' : m.phone;
  },
  ack: (f, m) => (field(f, 'ack')?.checked ? '' : m.ack),
};

const stepFields = (form: HTMLFormElement, step: number) =>
  step === 1 ? ['type', 'postcode', 'units', 'rent'] : ['name', contactPref(form), 'ack'];

/** HB-YYYYMMDD-XXXX, the format the thank-you page accepts. */
function makeRef(): string {
  const d = new Date();
  const ymd = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const rnd = [...crypto.getRandomValues(new Uint8Array(4))].map((b) => alphabet[b % alphabet.length]).join('');
  return `HB-${ymd}-${rnd}`;
}

const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Brings the top of the form into view; returns false when it already is. */
function scrollToForm(form: HTMLFormElement): boolean {
  const top = form.getBoundingClientRect().top;
  if (top >= 80) return false;
  if (window.lenis) window.lenis.scrollTo(form, { offset: -100 });
  else window.scrollTo({ top: top + window.scrollY - 100, behavior: reducedMotion() ? 'auto' : 'smooth' });
  return true;
}

function timeoutSignal(ms: number): AbortSignal {
  if ('timeout' in AbortSignal) return AbortSignal.timeout(ms);
  const c = new AbortController();
  setTimeout(() => c.abort(new DOMException('Timed out', 'TimeoutError')), ms);
  return c.signal;
}

/** The lead as label → value pairs, in the order a person reads them. */
function describeLead(form: HTMLFormElement, ref: string, lang: string, d: MailDict, numberLocale: string): [string, string][] {
  const pc = parsePostcode(val(form, 'postcode'));
  const rent = parseRent(val(form, 'rent'), lang);
  const pref = contactPref(form);
  const L = d.labels;
  const rows: [string, string][] = [
    [L.ref, ref],
    [L.type, d.types[radio(form, 'type')] ?? radio(form, 'type')],
    [L.postcode, pc ? `${pc.postcode} (${d.countries[pc.country]})` : val(form, 'postcode')],
    [L.units, val(form, 'units')],
    [L.rent, rent !== null && val(form, 'rent') ? formatRent(rent, numberLocale, d.perMonth) : d.notGiven],
    [L.timing, d.timings[val(form, 'timing')] ?? d.notGiven],
    [L.name, val(form, 'name')],
    [L.contactPref, d.contactPrefs[pref]],
    [pref === 'email' ? L.email : L.phone, val(form, pref)],
  ];
  if (val(form, 'message')) rows.push([L.message, val(form, 'message')]);
  rows.push([L.ack, d.ackValue], [L.language, `${d.languages[lang]} (${lang})`]);
  return rows;
}

export function initLeadForm(form: HTMLFormElement) {
  const m: Msgs = JSON.parse(form.dataset.msgs ?? '{}');
  const mail: MailData = JSON.parse(form.dataset.mail ?? '{}');
  const lang = form.dataset.lang ?? 'en';
  const steps = [...form.querySelectorAll<HTMLFieldSetElement>('[data-step]')];
  const label = form.querySelector<HTMLElement>('[data-step-label]')!;
  const progress = form.querySelector<HTMLElement>('[data-progress]')!;
  const summary = form.querySelector<HTMLElement>('[data-summary]')!;
  const sendError = form.querySelector<HTMLElement>('[data-send-error]')!;
  const mailLink = form.querySelector<HTMLAnchorElement>('[data-mail-link]')!;
  const submitBtn = form.querySelector<HTMLButtonElement>('[data-submit]')!;
  const submitLabel = submitBtn.querySelector<HTMLElement>('[data-submit-label]')!;
  const stepTemplate = label.dataset.template ?? '';
  const touched = new Set<string>();
  let current = 1;
  let ref = '';

  const showError = (name: string, msg: string) => {
    const wrap = form.querySelector<HTMLElement>(`[data-field="${name}"]`);
    const err = form.querySelector<HTMLElement>(`#err-${name}`);
    if (err) err.textContent = msg;
    const target = wrap?.querySelector<HTMLElement>('[role="radiogroup"]') ?? field(form, name);
    target?.setAttribute('aria-invalid', msg ? 'true' : 'false');
  };
  const hasError = (name: string) => !!form.querySelector(`#err-${name}`)?.textContent;

  const validate = (names: string[]) => {
    const bad: string[] = [];
    for (const n of names) {
      const msg = rules[n]?.(form, m) ?? '';
      showError(n, msg);
      if (msg) bad.push(n);
    }
    return bad;
  };

  const focusField = (name: string, preventScroll = false) => {
    const wrap = form.querySelector(`[data-field="${name}"]`);
    const el =
      wrap?.querySelector<HTMLElement>('input:checked:not([type="hidden"])') ??
      wrap?.querySelector<HTMLElement>('input:not([type="hidden"]), textarea, [data-select-button]');
    el?.focus({ preventScroll });
  };

  // Contact preference decides which of phone and email is shown and required.
  // The other one is disabled, so it is neither validated nor sent.
  const syncContact = () => {
    const pref = contactPref(form);
    form.querySelectorAll<HTMLElement>('[data-contact]').forEach((wrap) => {
      const on = wrap.dataset.contact === pref;
      wrap.hidden = !on;
      wrap.querySelector('input')!.disabled = !on;
      if (!on) showError(wrap.dataset.contact!, '');
    });
  };

  // Prefill from the homepage quick form (?type=…&postcode=…).
  const params = new URLSearchParams(location.search);
  const type = params.get('type');
  if (type) {
    const r = form.querySelector<HTMLInputElement>(`input[name="type"][value="${CSS.escape(type)}"]`);
    if (r) r.checked = true;
  }
  const pc = params.get('postcode')?.slice(0, 10).trim();
  if (pc) field(form, 'postcode')!.value = parsePostcode(pc)?.postcode ?? pc;
  syncContact();

  const goTo = (n: number) => {
    current = n;
    steps.forEach((s) => (s.hidden = Number(s.dataset.step) !== n));
    progress.style.width = `${(n / steps.length) * 100}%`;
    const title = steps[n - 1].dataset.title ?? '';
    label.textContent = `${stepTemplate.replace('{n}', String(n)).replace('{total}', String(steps.length))} · ${title}`;
    summary.hidden = true;
    sendError.hidden = true;
    const scrolled = scrollToForm(form);
    focusField(stepFields(form, n)[0], scrolled);
  };

  const fail = (bad: string[]) => {
    summary.textContent = m.summary;
    summary.hidden = false;
    focusField(bad[0]);
  };

  // Re-validation. A blur that adds or removes an error message moves
  // everything below it, so while a pointer is pressed (the blur came from a
  // click elsewhere) the check waits until that click has landed. Otherwise
  // the button or choice under the pointer slides away and the click is lost.
  let pointerDown = false;
  const deferred = new Set<string>();
  const flush = () => {
    pointerDown = false;
    if (!deferred.size) return;
    // pointerup, mouseup and click are dispatched in one task; run after them.
    setTimeout(() => {
      const names = [...deferred].filter((n) => touched.has(n));
      deferred.clear();
      validate(names);
    });
  };
  document.addEventListener('pointerdown', () => (pointerDown = true), true);
  document.addEventListener('pointerup', flush, true);
  document.addEventListener('pointercancel', flush, true);

  form.addEventListener('focusout', (e) => {
    const name = (e.target as HTMLInputElement).name;
    if (!rules[name]) return;
    if (val(form, name)) touched.add(name);
    if (!touched.has(name)) return;
    if (pointerDown) deferred.add(name);
    else validate([name]);
  });
  // While typing, only clear an error once the value is right; never add one mid-word.
  form.addEventListener('input', (e) => {
    const name = (e.target as HTMLInputElement).name;
    if (rules[name] && hasError(name) && !rules[name](form, m)) showError(name, '');
  });
  form.addEventListener('change', (e) => {
    const el = e.target as HTMLInputElement;
    if (el.name === 'contactPref') {
      syncContact();
      return;
    }
    if (rules[el.name] && (el.type === 'radio' || el.type === 'checkbox')) {
      touched.add(el.name);
      validate([el.name]);
    }
  });

  form.querySelector('[data-next]')?.addEventListener('click', () => {
    const names = stepFields(form, 1);
    names.forEach((n) => touched.add(n));
    const bad = validate(names);
    if (bad.length) return fail(bad);
    goTo(2);
  });
  form.querySelector('[data-back]')?.addEventListener('click', () => goTo(1));

  const showSendError = (lines: [string, string][]) => {
    const p = mail.page;
    const subject = p.subject
      .replace('{ref}', ref)
      .replace('{type}', p.types[radio(form, 'type')] ?? '')
      .replace('{postcode}', parsePostcode(val(form, 'postcode'))?.postcode ?? val(form, 'postcode'));
    const body = [p.intro, '', ...lines.map(([k, v]) => `${k}: ${v.slice(0, 1200)}`)].join('\r\n');
    mailLink.href = `mailto:${mail.to}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    // Hide first so assistive tech announces the alert again on a repeated failure.
    sendError.hidden = true;
    requestAnimationFrame(() => {
      sendError.hidden = false;
      sendError.focus();
    });
  };

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (current === 1) {
      form.querySelector<HTMLButtonElement>('[data-next]')?.click();
      return;
    }
    sendError.hidden = true;
    const names = stepFields(form, 2);
    names.forEach((n) => touched.add(n));
    const bad = validate(names);
    if (bad.length) return fail(bad);
    summary.hidden = true;

    ref ||= makeRef(); // one reference per request, also across retries
    const thanks = `${form.dataset.thanks}?ref=${encodeURIComponent(ref)}`;
    if (val(form, 'website')) return location.assign(thanks); // honeypot tripped: pretend it worked

    const pageLines = describeLead(form, ref, lang, mail.page, lang === 'nl' ? 'nl-NL' : 'en-GB');

    submitBtn.disabled = true;
    submitLabel.textContent = m.sending;
    form.setAttribute('aria-busy', 'true');

    try {
      const key = form.dataset.key;
      if (key) {
        const en = mail.en;
        const submitted = new Intl.DateTimeFormat('en-GB', {
          dateStyle: 'medium',
          timeStyle: 'short',
          timeZone: 'Europe/Berlin',
        }).format(new Date());
        // Readable labels and values: this object becomes the email body.
        const payload: Record<string, string | boolean> = {
          access_key: key,
          subject: `New lead ${ref} · ${en.types[radio(form, 'type')]} · ${parsePostcode(val(form, 'postcode'))?.postcode}`,
          from_name: 'Huurbaken website',
          ...Object.fromEntries(describeLead(form, ref, lang, en, 'de-DE')),
          [en.labels.submitted]: `${submitted} (Düsseldorf time)`,
        };
        if (contactPref(form) === 'email') payload.replyto = val(form, 'email');
        if (field(form, 'botcheck')?.checked) payload.botcheck = true;

        const res = await fetch('https://api.web3forms.com/submit', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify(payload),
          signal: timeoutSignal(SEND_TIMEOUT_MS),
        });
        // Only Web3Forms' own JSON confirmation counts. A 200 with an HTML
        // body (a captive portal, a proxy error page) is a failure too.
        const json = await res.json().catch(() => null);
        if (!res.ok || json?.success !== true) throw new Error(json?.message ?? res.statusText);
      } else {
        await new Promise((r) => setTimeout(r, 600)); // demo mode: nothing is sent
      }
      location.assign(thanks);
    } catch {
      submitBtn.disabled = false;
      submitLabel.textContent = m.submit;
      form.removeAttribute('aria-busy');
      showSendError(pageLines);
    }
  });
}
