// Shared by every HTML entry. The page is rendered synchronously and already scrolled, so that the
// first frame (the one a view transition captures) is complete.
import React from 'react';
import { flushSync } from 'react-dom';
import ReactDOM from 'react-dom/client';
import '@fontsource-variable/instrument-sans';
import '../index.css';
import { registerHeadLinks } from './headLinks';
import { LanguageContext, toLang } from './language';
import { setupPageTransitions } from './pageTransitions';
import { scrollToHash } from './scrollToHash';
import { setupSmoothScroll } from './smoothScroll';
import { initTheme } from './theme';

export function mountPage(element: HTMLElement, page: React.ReactNode): void {
  initTheme();
  setupPageTransitions();
  setupSmoothScroll();
  registerHeadLinks();
  const root = ReactDOM.createRoot(element);
  flushSync(() =>
    root.render(
      <React.StrictMode>
        <LanguageContext value={toLang(document.documentElement.lang)}>{page}</LanguageContext>
      </React.StrictMode>,
    ),
  );
  scrollToHash();
}
