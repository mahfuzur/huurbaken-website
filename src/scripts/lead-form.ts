// Two-step lead form: validation, step navigation, prefill from the quick form,
// and submission (Web3Forms when a key is configured, otherwise demo mode).

type Msgs = Record<string, string>;
type Validator = (form: HTMLFormElement, m: Msgs) => string;

const val = (form: HTMLFormElement, name: string) =>
  ((form.elements.namedItem(name) as HTMLInputElement | null)?.value ?? '').trim();
const checked = (form: HTMLFormElement, name: string) =>
  !!form.querySelector<HTMLInputElement>(`input[name="${name}"]:checked`);

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE = /^\+?[0-9 ()./-]{7,20}$/;

const rules: Record<string, Validator> = {
  type: (f, m) => (checked(f, 'type') ? '' : m.choose),
  street: (f, m) => (val(f, 'street') ? '' : m.required),
  postcode: (f, m) => {
    const v = val(f, 'postcode');
    if (!v) return m.required;
    const country = val(f, 'country');
    if (country === 'DE' && !/^\d{5}$/.test(v)) return m.postcodeDE;
    if (country === 'NL' && !/^[1-9]\d{3}\s?[A-Za-z]{2}$/.test(v)) return m.postcodeNL;
    return '';
  },
  city: (f, m) => (val(f, 'city') ? '' : m.required),
  country: (f, m) => (val(f, 'country') ? '' : m.choose),
  units: (f, m) => {
    const n = Number(val(f, 'units'));
    return Number.isInteger(n) && n >= 1 && n <= 999 ? '' : m.units;
  },
  rent: (f, m) => {
    const v = val(f, 'rent').replace(/[\s.,]/g, '');
    return !v || /^\d{1,9}$/.test(v) ? '' : m.rent;
  },
  occupancy: (f, m) => (checked(f, 'occupancy') ? '' : m.choose),
  timing: (f, m) => (val(f, 'timing') ? '' : m.choose),
  name: (f, m) => (val(f, 'name').length >= 2 ? '' : m.required),
  email: (f, m) => {
    const v = val(f, 'email');
    return !v ? m.required : EMAIL.test(v) ? '' : m.email;
  },
  phone: (f, m) => {
    const v = val(f, 'phone');
    const digits = v.replace(/\D/g, '');
    return !v ? m.required : PHONE.test(v) && digits.length >= 7 ? '' : m.phone;
  },
  consent: (f, m) => ((f.elements.namedItem('consent') as HTMLInputElement).checked ? '' : m.consent),
};

const stepFields: Record<number, string[]> = {
  1: ['type', 'street', 'postcode', 'city', 'country', 'units', 'rent', 'occupancy', 'timing'],
  2: ['name', 'email', 'phone', 'consent'],
};

function makeRef(): string {
  const d = new Date();
  const ymd = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
  const rnd = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `HB-${ymd}-${rnd}`;
}

// Sets a Headless UI select (Select.tsx). The hidden input changes at once;
// the component picks the value up now or when it hydrates.
function setSelectValue(form: HTMLFormElement, name: string, value: string) {
  const wrap = form.querySelector<HTMLElement>(`[data-select="${name}"]`);
  const input = form.elements.namedItem(name) as HTMLInputElement | null;
  if (input) input.value = value;
  if (wrap) {
    wrap.dataset.pending = value;
    wrap.dispatchEvent(new Event('hb:set'));
  }
}

export function initLeadForm(form: HTMLFormElement) {
  const m: Msgs = JSON.parse(form.dataset.msgs ?? '{}');
  const steps = [...form.querySelectorAll<HTMLFieldSetElement>('[data-step]')];
  const label = form.querySelector<HTMLElement>('[data-step-label]')!;
  const progress = form.querySelector<HTMLElement>('[data-progress]')!;
  const summary = form.querySelector<HTMLElement>('[data-summary]')!;
  const submitBtn = form.querySelector<HTMLButtonElement>('[data-submit]')!;
  const stepTemplate = label.dataset.template ?? '';
  const submitLabel = submitBtn.querySelector<HTMLElement>('[data-submit-label]')!;
  const touched = new Set<string>();
  let current = 1;

  // Prefill from the homepage quick form (?type=…&postcode=…).
  const params = new URLSearchParams(location.search);
  const type = params.get('type');
  if (type) form.querySelector<HTMLInputElement>(`input[name="type"][value="${CSS.escape(type)}"]`)?.click();
  const pc = params.get('postcode');
  if (pc) {
    (form.elements.namedItem('postcode') as HTMLInputElement).value = pc.slice(0, 10);
    if (/^\d{5}$/.test(pc.trim())) setSelectValue(form, 'country', 'DE');
    if (/^[1-9]\d{3}\s?[A-Za-z]{2}$/.test(pc.trim())) setSelectValue(form, 'country', 'NL');
  }

  const showError = (name: string, msg: string) => {
    const wrap = form.querySelector<HTMLElement>(`[data-field="${name}"]`);
    const err = form.querySelector<HTMLElement>(`#err-${name}`);
    if (err) err.textContent = msg;
    const target = wrap?.querySelector<HTMLElement>('[role="radiogroup"], [data-select-button]') ?? (form.elements.namedItem(name) as HTMLElement | null);
    if (target && 'setAttribute' in target) target.setAttribute('aria-invalid', msg ? 'true' : 'false');
  };

  const validate = (names: string[]) => {
    const bad: string[] = [];
    for (const n of names) {
      const msg = rules[n]?.(form, m) ?? '';
      showError(n, msg);
      if (msg) bad.push(n);
    }
    return bad;
  };

  const focusField = (name: string) => {
    const el =
      form.querySelector<HTMLInputElement>(`[data-field="${name}"] input:not([type="hidden"])`) ??
      form.querySelector<HTMLElement>(`[data-field="${name}"] [data-select-button]`) ??
      form.querySelector<HTMLElement>(`[data-field="${name}"] select, [data-field="${name}"] textarea`);
    el?.focus();
  };

  const goTo = (n: number) => {
    current = n;
    steps.forEach((s) => (s.hidden = Number(s.dataset.step) !== n));
    progress.style.width = `${(n / steps.length) * 100}%`;
    const title = steps[n - 1].dataset.title ?? '';
    label.textContent = `${stepTemplate.replace('{n}', String(n)).replace('{total}', String(steps.length))} · ${title}`;
    summary.hidden = true;
    const top = form.getBoundingClientRect().top + scrollY - 100;
    if (form.getBoundingClientRect().top < 80) scrollTo({ top, behavior: 'smooth' });
    focusField(stepFields[n][0]);
  };

  const fail = (bad: string[]) => {
    summary.textContent = m.summary;
    summary.hidden = false;
    focusField(bad[0]);
  };

  // Live re-validation once a field has been visited and left.
  form.addEventListener('focusout', (e) => {
    const name = (e.target as HTMLInputElement).name;
    if (name && rules[name] && (form.elements.namedItem(name) as HTMLInputElement)?.value) touched.add(name);
    if (touched.has(name)) validate([name]);
  });
  form.addEventListener('change', (e) => {
    const name = (e.target as HTMLInputElement).name;
    if (name === 'country' && val(form, 'postcode')) validate(['postcode']);
    if (rules[name] && (touched.has(name) || (e.target as HTMLInputElement).type !== 'text')) {
      touched.add(name);
      validate([name]);
    }
  });

  form.querySelector('[data-next]')?.addEventListener('click', () => {
    stepFields[1].forEach((n) => touched.add(n));
    const bad = validate(stepFields[1]);
    if (bad.length) return fail(bad);
    goTo(2);
  });
  form.querySelector('[data-back]')?.addEventListener('click', () => goTo(1));

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (current === 1) {
      form.querySelector<HTMLButtonElement>('[data-next]')?.click();
      return;
    }
    stepFields[2].forEach((n) => touched.add(n));
    const bad = validate(stepFields[2]);
    if (bad.length) return fail(bad);
    if (val(form, 'website')) return; // honeypot tripped: silently drop

    const data = Object.fromEntries(new FormData(form).entries()) as Record<string, string>;
    delete data.website;
    const ref = makeRef();
    const lead = { ref, lang: form.dataset.lang, submittedAt: new Date().toISOString(), ...data };
    const thanks = `${form.dataset.thanks}?ref=${encodeURIComponent(ref)}`;

    submitBtn.disabled = true;
    submitLabel.textContent = m.sending;

    try {
      const key = form.dataset.key;
      if (key) {
        const res = await fetch('https://api.web3forms.com/submit', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify({
            access_key: key,
            subject: `Huurbaken lead ${ref}: ${data.type}, ${data.city}`,
            from_name: 'Huurbaken website',
            ...lead,
          }),
        });
        const json = await res.json().catch(() => ({}));
        if (!res.ok || json.success === false) throw new Error(json.message ?? res.statusText);
      } else {
        await new Promise((r) => setTimeout(r, 600));
      }
      try {
        const store = JSON.parse(localStorage.getItem('hb-leads') ?? '[]');
        store.push(lead);
        localStorage.setItem('hb-leads', JSON.stringify(store.slice(-20)));
      } catch {}
      location.assign(thanks);
    } catch {
      summary.textContent = m.network;
      summary.hidden = false;
      submitBtn.disabled = false;
      submitLabel.textContent = m.submit;
    }
  });
}
