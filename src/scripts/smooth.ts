// Lenis smooth scrolling for wheel and trackpad. Touch keeps native scrolling
// (Lenis's default, syncTouch: false). Never runs when the visitor asks for
// reduced motion; window.lenis stays undefined then, so callers fall back to
// native scrolling.
import Lenis from 'lenis';

declare global {
  interface Window {
    lenis?: {
      scrollTo(target: number | string | HTMLElement, options?: { offset?: number; immediate?: boolean }): void;
      stop(): void;
      start(): void;
    };
  }
}

let lenis: Lenis | null = null;

export function startSmoothScroll() {
  if (lenis) return;
  lenis = new Lenis({
    autoRaf: true,
    // Headless UI listboxes scroll on their own; [data-lenis-prevent] is
    // honoured by Lenis itself.
    prevent: (node) => node.getAttribute?.('role') === 'listbox',
  });
  window.lenis = lenis;
}

export function stopSmoothScroll() {
  lenis?.destroy();
  lenis = null;
  // The Lenis constructor writes a version stamp to window.lenis; clear it so
  // "window.lenis is undefined" really means "no smooth scrolling".
  window.lenis = undefined;
}

const focusable = 'a[href], button, input, select, textarea, [tabindex]';

// In-page anchors: glide with Lenis instead of jumping. Lenis subtracts the
// root's scroll-padding-top (header height + 1rem), so targets land below the
// sticky header. Focus follows the link, as a native fragment jump would do
// for focusable targets, so the skip link still moves keyboard focus.
document.addEventListener('click', (e) => {
  if (!lenis || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  const link = (e.target as Element | null)?.closest?.<HTMLAnchorElement>('a[href*="#"]');
  if (!link || (link.target && link.target !== '_self')) return;
  const url = new URL(link.href);
  if (url.origin !== location.origin || url.pathname !== location.pathname || url.search !== location.search) return;
  const id = decodeURIComponent(url.hash.slice(1));
  const target = id ? document.getElementById(id) : null;
  if (!target) return;
  e.preventDefault();
  if (location.hash !== url.hash) history.pushState(null, '', url.hash);
  if (!target.matches(focusable)) {
    target.setAttribute('tabindex', '-1');
    target.dataset.anchorTarget = '';
  }
  target.focus({ preventScroll: true });
  lenis.scrollTo(target);
});
