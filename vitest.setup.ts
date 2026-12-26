import '@testing-library/jest-dom/vitest';
import { afterEach } from 'vitest';
import { cleanup } from '@testing-library/react';

// vitest.config.ts does not enable `test.globals`, so React Testing Library's
// built-in auto-cleanup (which only hooks a global `afterEach`) never registers.
// Do it explicitly here so every test file gets a fresh DOM between tests
// without having to import and call `cleanup()` itself.
afterEach(() => {
  cleanup();
});

// jsdom lacks these browser APIs. Tests that care about them install their own doubles.
if (typeof window !== 'undefined') {
  class IdleObserver {
    observe() {}
    unobserve() {}
    disconnect() {}
  }
  window.IntersectionObserver ??= IdleObserver as unknown as typeof IntersectionObserver;
  window.ResizeObserver ??= IdleObserver as unknown as typeof ResizeObserver;
  window.matchMedia ??= (media: string) =>
    ({
      matches: false,
      media,
      addEventListener: () => {},
      removeEventListener: () => {},
    }) as unknown as MediaQueryList;
  // jsdom only reports "not implemented" here; null is what a browser without WebGL returns.
  HTMLCanvasElement.prototype.getContext = () => null;
}
