// Entry point for scroll and motion enhancements, loaded once from Layout.
// Under prefers-reduced-motion nothing is downloaded: Lenis and Motion are
// fetched only when the visitor has not asked for less motion. If the setting
// changes while the page is open, smooth scrolling follows it and any content
// still waiting for its reveal is shown at once.
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const root = document.documentElement;

const loadSmooth = () => import('./smooth');
let reveal: Promise<typeof import('./reveal')> | null = null;

if (!reduce.matches) {
  reveal = import('./reveal');
  reveal.then((m) => m.initReveal());
  loadSmooth().then((m) => m.startSmoothScroll());
}

reduce.addEventListener('change', async ({ matches }) => {
  root.classList.toggle('js-motion', !matches);
  const smooth = await loadSmooth();
  if (matches) {
    smooth.stopSmoothScroll();
    (await reveal)?.revealAll();
  } else {
    smooth.startSmoothScroll();
  }
});
