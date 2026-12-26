// @vitest-environment node
//
// Each case study is its own HTML entry in the Vite multi-page build. This keeps the static
// head (title, description, OG, canonical) and the sitemap in step with config/caseStudies.ts.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
// @ts-expect-error -- jsdom ships no types and this is its only direct use
import { JSDOM } from 'jsdom';
import type { Plugin, UserConfig } from 'vite';
import { describe, expect, it } from 'vitest';
import { caseStudies, getCaseStudy } from './config/caseStudies';

const ORIGIN = 'https://paristat.github.io/portfolio/';
const read = (file: string) => readFileSync(resolve(import.meta.dirname, file), 'utf8');

describe('case study HTML entries', () => {
  it.each(caseStudies.map((study) => [study.slug, study] as const))(
    '%s has its own entry with matching meta, CSP-safe head and a root element',
    (slug, study) => {
      const html = read(`projects/${slug}/index.html`);

      expect(html).toContain(`<title>${study.title}`);
      expect(html).toContain(`<link rel="canonical" href="${ORIGIN}projects/${slug}/" />`);
      expect(html).toContain(`<meta property="og:url" content="${ORIGIN}projects/${slug}/" />`);
      expect(html).toContain('property="og:title"');
      expect(html).toContain('name="description"');
      expect(html).toContain(study.metaDescription);
      expect(html).not.toContain('fonts.googleapis.com');
      expect(html).toContain(`data-case-study="${slug}"`);
      expect(html).toMatch(/<head>/); // the CSP plugin injects after this exact tag
      expect(html).not.toMatch(/<script(?![^>]*\bsrc=)(?![^>]*ld\+json)[^>]*>/);
    },
  );

  const PAGES = ['', ...caseStudies.map((study) => `projects/${study.slug}/`)].flatMap((page) => [
    { lang: 'en', page, file: `${page}index.html`, url: `${ORIGIN}${page}` },
    { lang: 'el', page, file: `el/${page}index.html`, url: `${ORIGIN}el/${page}` },
  ]);

  it.each(PAGES)(
    '$file declares its language, address and alternates',
    ({ lang, page, url, file }) => {
      const document: Document = new JSDOM(read(file)).window.document;
      const attribute = (selector: string, name = 'content') =>
        document.querySelector(selector)?.getAttribute(name);
      const alternate = (hreflang: string) =>
        attribute(`link[rel="alternate"][hreflang="${hreflang}"]`, 'href');

      expect(document.documentElement.lang).toBe(lang);
      expect(attribute('link[rel="canonical"]', 'href')).toBe(url);
      expect(attribute('meta[property="og:url"]')).toBe(url);
      expect(alternate('en')).toBe(`${ORIGIN}${page}`);
      expect(alternate('el')).toBe(`${ORIGIN}el/${page}`);
      expect(alternate('x-default')).toBe(`${ORIGIN}${page}`);
      for (const meta of ['meta[property="og:title"]', 'meta[name="twitter:title"]']) {
        expect(attribute(meta)).toBe(document.title);
      }
      const description = attribute('meta[name="description"]');
      expect(attribute('meta[property="og:description"]')).toBe(description);
      expect(attribute('meta[name="twitter:description"]')).toBe(description);
      if (lang === 'el') expect(description).toMatch(/[\u0370-\u03ff]/);
      expect(read('public/sitemap.xml')).toContain(`<loc>${url}</loc>`);
    },
  );

  it.each(caseStudies.map((study) => study.slug))(
    'the Greek %s page is titled in Greek',
    (slug) => {
      const study = getCaseStudy(slug, 'el')!;
      const html = read(`el/projects/${slug}/index.html`);

      expect((new JSDOM(html).window.document as Document).title).toContain(study.title);
      expect(html).toContain(study.metaDescription);
      expect(html).toContain(`data-case-study="${slug}"`);
    },
  );

  it('builds every page in both languages', async () => {
    const { default: config } = await import('./vite.config');
    const input = (config as UserConfig).build?.rolldownOptions?.input as Record<string, string>;

    for (const { file } of PAGES) {
      expect(Object.values(input)).toContain(resolve(import.meta.dirname, file));
    }
  });

  it('keeps the home page free of third-party fonts too', () => {
    expect(read('index.html')).not.toMatch(/fonts\.(googleapis|gstatic)/);
  });

  it('lists the home page and every case study in the sitemap', () => {
    const sitemap = read('public/sitemap.xml');

    expect(sitemap).toContain(`<loc>${ORIGIN}</loc>`);
    for (const study of caseStudies) {
      expect(sitemap).toContain(`<loc>${ORIGIN}projects/${study.slug}/</loc>`);
    }
  });

  it('makes the built entry script block rendering, and never inlines fonts', async () => {
    const { default: config } = await import('./vite.config');
    const { plugins, build } = config as UserConfig;
    const plugin = (plugins?.flat() as Plugin[]).find(
      (p) => p.name === 'portfolio-render-blocking-entry',
    );
    const hook = plugin?.transformIndexHtml as { handler: (html: string) => string };
    const limit = build?.assetsInlineLimit as (file: string) => boolean | undefined;

    expect(hook.handler('<script type="module" crossorigin src="a.js"></script>')).toContain(
      '<script type="module" blocking="render" crossorigin',
    );
    expect(limit('font.woff2')).toBe(false);
    expect(limit('icon.png')).toBeUndefined();
  });

  it('builds every case study as a Rollup input', async () => {
    const { default: config } = await import('./vite.config');
    const input = (config as UserConfig).build?.rolldownOptions?.input as Record<string, string>;

    for (const study of caseStudies) {
      expect(Object.values(input)).toContain(
        resolve(import.meta.dirname, `projects/${study.slug}/index.html`),
      );
    }
    expect(Object.values(input)).toContain(resolve(import.meta.dirname, 'index.html'));
  });
});
