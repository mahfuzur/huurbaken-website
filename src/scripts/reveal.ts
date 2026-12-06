// Scroll reveals: [data-reveal] fades and rises in once when it enters the
// viewport; [data-reveal-stagger] does the same for its direct children, one
// after another.
//
// Content is never hidden by CSS alone. This module hides only what it is
// about to animate: elements below the fold at load get [data-reveal-pending]
// (styled in global.css), and the attribute comes off when the animation ends.
// Anything already on screen is left alone, so there is no flash of hidden
// above-the-fold content, no layout shift (opacity and transform only), and
// without JS or with reduced motion nothing is ever hidden.
import { animate } from 'motion/mini';
import { inView, stagger } from 'motion';

const PENDING = 'data-reveal-pending';
const ease = [0.22, 1, 0.36, 1] as const; // ease-out quint

let pending: HTMLElement[] = [];

const settle = (el: HTMLElement) => {
  el.removeAttribute(PENDING);
  el.style.removeProperty('opacity');
  el.style.removeProperty('transform');
};

const play = (host: HTMLElement, targets: HTMLElement[], step = 0) => {
  if (!host.hasAttribute(PENDING)) return;
  if (!targets.length) return settle(host);
  animate(
    targets,
    { opacity: [0, 1], transform: ['translateY(16px)', 'translateY(0)'] },
    { duration: 0.6, ease: [...ease], delay: step ? stagger(step) : 0 },
  ).finished.then(() => {
    targets.forEach((t) => t.style.removeProperty('opacity'));
    targets.forEach((t) => t.style.removeProperty('transform'));
    settle(host);
  });
};

export function initReveal() {
  const vh = innerHeight;
  const onScreen = (el: HTMLElement) => {
    const r = el.getBoundingClientRect();
    return r.top < vh && r.bottom > 0;
  };
  // Read everything first, then write, so the check costs one layout.
  const groups = [...document.querySelectorAll<HTMLElement>('[data-reveal-stagger]')].filter((el) => !onScreen(el));
  const singles = [...document.querySelectorAll<HTMLElement>('[data-reveal]:not([data-reveal-stagger])')].filter((el) => !onScreen(el));
  pending = [...groups, ...singles];
  pending.forEach((el) => el.setAttribute(PENDING, ''));

  const opts = { margin: '0px 0px -8% 0px' };
  groups.forEach((el) => inView(el, () => play(el, [...el.children] as HTMLElement[], 0.08), opts));
  singles.forEach((el) => inView(el, () => play(el, [el]), opts));
}

/** Show everything at once, e.g. when the visitor switches reduced motion on. */
export function revealAll() {
  pending.forEach(settle);
  pending = [];
}
