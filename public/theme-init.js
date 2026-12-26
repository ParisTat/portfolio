// Loaded by every page's <head>, so a saved light theme is there before the first paint. A file
// rather than inline, because the CSP allows no inline script. Keep in step with utils/theme.ts.
try {
  if (localStorage.getItem('theme') === 'light') document.documentElement.dataset.theme = 'light';
} catch {
  // Storage is blocked: stay dark.
}
