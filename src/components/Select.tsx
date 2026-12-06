// Branded select built on the Headless UI Listbox. It renders on the server
// with a hidden input, so the form posts the value even before hydration.
// lead-form.ts talks to it through DOM events (see setSelectValue there):
//  - "hb:set" on the wrapper sets the value (data-pending holds it until hydrated)
//  - a bubbling "change" on the hidden input reports a choice made by the user
// Enter on the closed button opens the list (Headless UI would submit the form).
import { useEffect, useRef, useState } from 'react';
import { Listbox, ListboxButton, ListboxOption, ListboxOptions } from '@headlessui/react';
import '../styles/select.css';

type Option = { value: string; label: string };
interface Props {
  id: string;
  name: string;
  options: Option[];
  defaultValue?: string;
  placeholder?: string;
  labelledBy: string;
  describedBy?: string;
  size?: 'md' | 'lg';
}

export default function Select({ id, name, options, defaultValue = '', placeholder = '', labelledBy, describedBy, size = 'md' }: Props) {
  const [value, setValue] = useState(defaultValue);
  const root = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const byUser = useRef(false);

  useEffect(() => {
    const el = root.current!;
    const apply = () => {
      const v = el.dataset.pending;
      delete el.dataset.pending;
      if (v !== undefined && options.some((o) => o.value === v)) setValue(v);
    };
    apply();
    el.addEventListener('hb:set', apply);
    return () => el.removeEventListener('hb:set', apply);
  }, [options]);

  // Headless UI manages aria-labelledby/-describedby itself and drops ours,
  // so set them on the button directly: name = label + current value,
  // description = the field's error message.
  useEffect(() => {
    const btn = root.current!.querySelector('[data-select-button]')!;
    btn.setAttribute('aria-labelledby', `${labelledBy} ${id}`);
    if (describedBy) btn.setAttribute('aria-describedby', describedBy);
  }, [id, labelledBy, describedBy]);

  // Headless UI submits the surrounding form on Enter. Inside a two-step form
  // that skips ahead without a choice, so Enter opens the list instead, the
  // same as Space. This listener runs in the capture phase, before React's.
  useEffect(() => {
    const el = root.current!;
    const onKey = (e: KeyboardEvent) => {
      const btn = e.target as HTMLElement;
      if (e.key !== 'Enter' || !btn.matches('[data-select-button]') || btn.hasAttribute('data-open')) return;
      e.preventDefault();
      e.stopPropagation();
      btn.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', code: 'Space', bubbles: true, cancelable: true }));
    };
    el.addEventListener('keydown', onKey, true);
    return () => el.removeEventListener('keydown', onKey, true);
  }, []);

  useEffect(() => {
    if (!byUser.current) return;
    byUser.current = false;
    input.current?.dispatchEvent(new Event('change', { bubbles: true }));
  }, [value]);

  const current = options.find((o) => o.value === value);

  return (
    <div ref={root} className={`hb-select hb-select--${size}`} data-select={name}>
      <input ref={input} type="hidden" name={name} value={value} />
      <Listbox value={value} onChange={(v: string) => { byUser.current = true; setValue(v); }}>
        <ListboxButton
          id={id}
          className="hb-select__button"
          data-select-button=""
        >
          <span className={current ? 'hb-select__value' : 'hb-select__value is-placeholder'}>{current?.label ?? placeholder}</span>
          <svg className="hb-select__chevron" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg>
        </ListboxButton>
        <ListboxOptions anchor={{ to: 'bottom start', gap: 6 }} modal={false} transition className="hb-select__options" data-lenis-prevent="">
          {options.map((o) => (
            <ListboxOption key={o.value} value={o.value} className="hb-select__option">
              <span>{o.label}</span>
              <svg className="hb-select__check" viewBox="0 0 24 24" aria-hidden="true"><path d="M20 6 9 17l-5-5" /></svg>
            </ListboxOption>
          ))}
        </ListboxOptions>
      </Listbox>
    </div>
  );
}
