import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LanguageContext, type Lang } from '../utils/language';
import LanguageSwitch from './LanguageSwitch';

const base = import.meta.env.BASE_URL;
const show = (lang: Lang, slug?: string) =>
  render(
    <LanguageContext value={lang}>
      <LanguageSwitch slug={slug} />
    </LanguageContext>,
  );
const english = () => screen.getByRole('link', { name: 'English' });
const greek = () => screen.getByRole('link', { name: 'Ελληνικά' });

afterEach(() => window.history.replaceState(null, '', '/'));

describe('LanguageSwitch', () => {
  it('shows both languages as text, each marked with its own language', () => {
    show('en');

    expect(english()).toHaveTextContent('EN');
    expect(english()).toHaveAttribute('lang', 'en');
    expect(english()).toHaveAttribute('hreflang', 'en');
    expect(greek()).toHaveTextContent('ΕΛ');
    expect(greek()).toHaveAttribute('lang', 'el');
    expect(greek()).toHaveAttribute('hreflang', 'el');
  });

  it.each([
    ['en', english, greek],
    ['el', greek, english],
  ] as const)('marks %s as the current language', (lang, current, other) => {
    show(lang);

    expect(current()).toHaveAttribute('aria-current', 'page');
    expect(other()).not.toHaveAttribute('aria-current');
  });

  it.each([
    ['the home page', undefined, base, `${base}el/`],
    ['a case study', 'ever-after', `${base}projects/ever-after/`, `${base}el/projects/ever-after/`],
  ])('leads to the same page from %s', (_page, slug, en, el) => {
    show('el', slug);

    expect(english()).toHaveAttribute('href', en);
    expect(greek()).toHaveAttribute('href', el);
  });

  it('keeps the section hash, also when it changes', () => {
    window.history.replaceState(null, '', '#stack');
    show('en');
    expect(greek()).toHaveAttribute('href', `${base}el/#stack`);

    act(() => {
      window.history.replaceState(null, '', '#contact');
      window.dispatchEvent(new HashChangeEvent('hashchange'));
    });

    expect(greek()).toHaveAttribute('href', `${base}el/#contact`);
    expect(english()).toHaveAttribute('href', `${base}#contact`);
  });

  describe('keeps the place on a plain click', () => {
    const stay = (event: Event) => event.preventDefault(); // jsdom cannot navigate
    let main: HTMLElement;

    /** A page whose headed sections sit this far below the top of the screen. */
    const page = (tops: Record<string, number>, slug?: string) => {
      main = document.body.appendChild(document.createElement('main'));
      for (const [id, top] of Object.entries(tops)) {
        const element = main.appendChild(document.createElement(slug ? 'h2' : 'section'));
        element.id = id;
        element.getBoundingClientRect = () => ({ top }) as DOMRect;
      }
      show('en', slug);
      window.addEventListener('click', stay);
    };

    beforeEach(() => {
      vi.spyOn(document.documentElement, 'scrollHeight', 'get').mockReturnValue(5000);
    });

    afterEach(() => {
      window.removeEventListener('click', stay);
      main.remove();
      vi.restoreAllMocks();
    });

    it('leads to the section in view, whatever the hash says', () => {
      window.history.replaceState(null, '', '#projects');
      page({ hero: -2000, projects: -1500, stack: -100, experience: 600 });

      fireEvent.click(greek());

      expect(greek()).toHaveAttribute('href', `${base}el/#stack`);
    });

    it('leads to the top from the hero, dropping an old hash', () => {
      window.history.replaceState(null, '', '#contact');
      page({ hero: 65, projects: 800 });

      fireEvent.click(greek());

      expect(greek()).toHaveAttribute('href', `${base}el/`);
    });

    it('leads to the last section at the end of the page', () => {
      // Scrolled as far as the page goes.
      vi.spyOn(window, 'scrollY', 'get').mockReturnValue(5000 - window.innerHeight);
      page({ ai: -900, contact: 500 });

      fireEvent.click(greek());

      expect(greek()).toHaveAttribute('href', `${base}el/#contact`);
    });

    it('does not skip ahead to a short section just below', () => {
      page({ 'cs-stack': -270, 'cs-result': 146, 'cs-next': 281 }, 'ever-after');

      fireEvent.click(greek());

      expect(greek()).toHaveAttribute('href', `${base}el/projects/ever-after/#cs-result`);
    });

    it('keeps the heading at the top of the screen, also at the end of the page', () => {
      vi.spyOn(window, 'scrollY', 'get').mockReturnValue(5000 - window.innerHeight);
      page({ 'cs-role': -500, 'cs-result': 146, 'cs-next': 300 }, 'ever-after');

      fireEvent.click(greek());

      expect(greek()).toHaveAttribute('href', `${base}el/projects/ever-after/#cs-result`);
    });

    it('leads to the matching heading of a case study', () => {
      page({ 'cs-problem': -700, 'cs-role': 120, 'cs-result': 900 }, 'ever-after');

      fireEvent.click(greek());

      expect(greek()).toHaveAttribute('href', `${base}el/projects/ever-after/#cs-role`);
    });

    it.each([{ ctrlKey: true }, { metaKey: true }, { shiftKey: true }, { button: 1 }])(
      'leaves %j to the plain address',
      (init) => {
        page({ hero: -2000, stack: -100 });

        fireEvent.click(greek(), init);

        expect(greek()).toHaveAttribute('href', `${base}el/`);
      },
    );
  });
});
