// @vitest-environment node
//
// Each case study is its own HTML entry in the Vite multi-page build. This keeps the static
// head (title, description, OG, canonical) and the sitemap in step with config/caseStudies.ts.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { caseStudies } from './config/caseStudies';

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
      expect(html).toContain('fonts.googleapis.com');
      expect(html).toContain(`data-case-study="${slug}"`);
      expect(html).toMatch(/<head>/); // the CSP plugin injects after this exact tag
      expect(html).not.toMatch(/<script(?![^>]*\bsrc=)(?![^>]*ld\+json)[^>]*>/);
    },
  );

  it('lists the home page and every case study in the sitemap', () => {
    const sitemap = read('public/sitemap.xml');

    expect(sitemap).toContain(`<loc>${ORIGIN}</loc>`);
    for (const study of caseStudies) {
      expect(sitemap).toContain(`<loc>${ORIGIN}projects/${study.slug}/</loc>`);
    }
  });

  it('builds every case study as a Rollup input', async () => {
    const { default: config } = await import('./vite.config');
    const resolved = typeof config === 'function' ? config({ command: 'build', mode: 'production' }) : config;
    const input = (await resolved).build?.rolldownOptions?.input as Record<string, string>;

    for (const study of caseStudies) {
      expect(Object.values(input)).toContain(resolve(import.meta.dirname, `projects/${study.slug}/index.html`));
    }
    expect(Object.values(input)).toContain(resolve(import.meta.dirname, 'index.html'));
  });
});
