/**
 * The page is rendered by script, so the browser's own jump to `#anchor` has nothing to hit on
 * arrival. Reload and back/forward are left alone: the browser restores their scroll position.
 */
export function scrollToHash(): void {
  const [entry] = performance.getEntriesByType('navigation') as PerformanceNavigationTiming[];
  if (entry?.type === 'reload' || entry?.type === 'back_forward') return;
  const id = window.location.hash.slice(1);
  const target = id ? document.getElementById(id) : null;
  if (!target) return;
  // A project card returns to the middle of the screen. Done with a margin, not `block: 'center'`,
  // because the browser may apply its own jump to the anchor afterwards and must agree.
  if (id.startsWith('project-')) {
    const padding = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
    const margin = Math.max(0, (window.innerHeight - target.offsetHeight) / 2 - padding);
    target.style.scrollMarginTop = `${margin}px`;
  }
  target.scrollIntoView({ block: 'start', behavior: 'instant' });
}
