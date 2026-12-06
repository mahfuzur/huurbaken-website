// Entry point for scroll enhancements, loaded once from Layout.
// Under prefers-reduced-motion nothing is downloaded: Lenis is fetched only
// when the visitor has not asked for less motion, and smooth scrolling
// follows the setting if it changes while the page is open.
const reduce = matchMedia('(prefers-reduced-motion: reduce)');

const loadSmooth = () => import('./smooth');

if (!reduce.matches) loadSmooth().then((m) => m.startSmoothScroll());

reduce.addEventListener('change', async ({ matches }) => {
  const smooth = await loadSmooth();
  if (matches) smooth.stopSmoothScroll();
  else smooth.startSmoothScroll();
});
