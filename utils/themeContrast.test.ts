// @vitest-environment node
//
// WCAG contrast of the colour tokens in index.css, in both themes: 4.5:1 for text, 3:1 for the
// borders of controls and for focus rings.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const css = readFileSync(resolve(import.meta.dirname, '../index.css'), 'utf8');

const tokens = (selector: string): Record<string, string> => {
  const block = css.slice(css.indexOf(`${selector} {`)).split('}')[0];
  return Object.fromEntries(
    [...block.matchAll(/--color-([a-z-]+):\s*(#[0-9a-f]{6});/g)].map((m) => [m[1], m[2]]),
  );
};

const dark = tokens('@theme');
const LIGHT = ":root[data-theme='light'],\n  [data-look='light']";
const themes = { dark, light: { ...dark, ...tokens(LIGHT) } };

const luminance = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((at) => {
    const channel = parseInt(hex.slice(at, at + 2), 16) / 255;
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

const ratio = (a: string, b: string) => {
  const [high, low] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (high + 0.05) / (low + 0.05);
};

const TEXT: [string, string[]][] = [
  ['ink', ['void', 'panel', 'hover', 'box', 'box-hot']],
  ['dim', ['void', 'panel', 'box', 'box-hot']],
  ['glow', ['void', 'panel']],
  ['link', ['void', 'panel']],
  ['error', ['void', 'panel']],
  ['placeholder', ['void']],
  ['on-glow', ['glow', 'glow-hover']],
];

const EDGES: [string, string[]][] = [
  ['control', ['void', 'panel']],
  ['field-line', ['void', 'panel']],
  ['link', ['void', 'panel']],
  ['glow', ['void', 'panel']],
];

describe.each(Object.entries(themes))('%s theme contrast', (_name, theme) => {
  it.each([
    ...TEXT.flatMap(([front, backs]) => backs.map((back) => [front, back, 4.5] as const)),
    ...EDGES.flatMap(([front, backs]) => backs.map((back) => [front, back, 3] as const)),
  ])('%s on %s is at least %d:1', (front, back, least) => {
    expect(theme[front]).toBeDefined();
    expect(theme[back]).toBeDefined();
    expect(ratio(theme[front], theme[back])).toBeGreaterThanOrEqual(least);
  });
});

/** The colour token a rule in index.css gives a property. */
const used = (selector: string, property: string): string | undefined => {
  const at = css.indexOf(`  ${selector} {`);
  const block = at < 0 ? '' : css.slice(at).split('}')[0];
  return new RegExp(`\\s${property}:[^;]*var\\(--color-([a-z-]+)\\)`).exec(block)?.[1];
};

// The header, its phone menu, the language switch, the pause button and focus: all on the page
// colour, which the menu panel repeats.
describe.each(Object.entries(themes))('%s theme, header and hero controls', (_name, theme) => {
  it.each([
    ['.header-link', 'color', 4.5],
    ['.header-link:hover', 'color', 4.5],
    ['.lang-switch a', 'color', 4.5],
    ['.lang-switch a:hover', 'color', 4.5],
    ['.lang-switch a[aria-current]', 'color', 4.5],
    ['.lang-switch a[aria-current]', 'border-color', 3],
    ['.btn', 'color', 4.5],
    ['.btn', 'border', 3],
    ['.hero-pause', 'color', 3],
    ['.hero-pause:hover', 'border-color', 3],
    [':focus-visible', 'outline', 3],
  ] as const)('%s %s is at least %d:1', (selector, property, least) => {
    const token = used(selector, property) ?? '';

    expect(theme[token], `${selector} ${property} uses a token`).toBeDefined();
    expect(ratio(theme[token], theme.void)).toBeGreaterThanOrEqual(least);
  });
});

it('keeps hard-coded colours out of the component rules', () => {
  // Between the first base rules and the light theme. The still hero picture is a picture.
  const rules = css
    .slice(css.indexOf('html:lang(el) {'), css.indexOf('/* Light theme (utils/theme.ts)'))
    .replace(/radial-gradient\([^;]*;/g, '');

  expect(rules.length).toBeGreaterThan(1000);
  expect(rules.match(/#[0-9a-f]{3,8}\b|rgba?\(/gi)).toBeNull();
});

// While the ring spreads (components/heroSweep.ts) parts of the page keep the old colours.
it('gives the dark look the same colours as the dark theme', () => {
  expect(tokens("[data-look='dark']")).toEqual(dark);
});
