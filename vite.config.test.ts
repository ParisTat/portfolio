// @vitest-environment node
//
// Importing vite.config.ts pulls in `vite` and `@tailwindcss/vite`, which use
// esbuild under the hood. esbuild's environment invariant check fails inside
// jsdom (its TextEncoder output isn't a real Uint8Array), so this suite runs
// under the plain Node environment instead of the project-wide jsdom default.
import { describe, expect, test } from 'vitest';
import { buildContentSecurityPolicy } from './vite.config';

describe('buildContentSecurityPolicy', () => {
  const csp = buildContentSecurityPolicy();

  test('restricts default-src and script-src to self, with no unsafe directives', () => {
    const scriptSrc = csp.split('; ').find((directive) => directive.startsWith('script-src'));

    expect(csp).toContain("default-src 'self'");
    expect(scriptSrc).toBe("script-src 'self'");
    expect(scriptSrc).not.toContain('unsafe-inline');
    expect(scriptSrc).not.toContain('unsafe-eval');
  });

  test('loads styles and fonts from the site only, with no inline styles', () => {
    expect(csp.split('; ')).toContain("style-src 'self'");
    expect(csp.split('; ')).toContain("font-src 'self'");
    expect(csp).not.toContain('unsafe-inline');
    expect(csp).not.toContain('googleapis');
    expect(csp).not.toContain('gstatic');
  });

  test('restricts images to same-origin and data URIs', () => {
    expect(csp).toContain("img-src 'self' data:");
    expect(csp).not.toMatch(/img-src[^;]*https:/);
  });

  test('allows only the contact form service via connect-src', () => {
    expect(csp.split('; ')).toContain("connect-src 'self' https://api.web3forms.com");
  });

  test('blocks plugins and restricts base/form targets', () => {
    expect(csp).toContain("object-src 'none'");
    expect(csp).toContain("base-uri 'self'");
    expect(csp).toContain("form-action 'self';");
  });

  test('upgrades insecure requests', () => {
    expect(csp).toContain('upgrade-insecure-requests');
  });
});
