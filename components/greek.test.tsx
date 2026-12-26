// The Greek pages: no English left behind, and every internal link stays in Greek.
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactNode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import App from '../App';
import { getCaseStudy } from '../config/caseStudies';
import { LanguageContext } from '../utils/language';
import CaseStudy from './CaseStudy';
import ContactSection from './ContactSection';
import { githubStatsFixture } from './github-activity/__fixtures__/githubStatsFixture';
import WeeklyBars from './github-activity/WeeklyBars';
import { weeklyTotals } from './github-activity/weeklyTotals';

const base = import.meta.env.BASE_URL;
const greek = (page: ReactNode) => render(<LanguageContext value="el">{page}</LanguageContext>);

/** Names and tech terms that stay in Latin letters on the Greek pages. */
const LATIN = new Set([
  'Paris Tataridis',
  'EN',
  'English',
  'AI',
  'UI',
  'API',
  'Email',
  'you@example.com',
  'Full-stack engineer',
  'Ever After',
  'Black Holes',
  'TalentPool',
  'React, TypeScript, Firebase, Cloudinary',
  'HTML, CSS, JavaScript',
  'React, TypeScript, Supabase, Capacitor',
  'Interface',
  'Server',
  'Testing',
  'Deployment',
  'React, TypeScript, Razor, Vite, Tailwind CSS',
  'SQL Server, PostgreSQL, Firebase, Supabase',
  'Vitest, Playwright, Firebase emulator',
  'C#, .NET, REST APIs',
  'GitHub Actions, IIS',
  'Review',
  'Prompt Engineering & Programming with OpenAI, Columbia University',
  'Get Started with Microsoft Fabric, Microsoft Learn',
  'Claude 101, Anthropic',
  'LinkedIn',
  'GitHub',
  'Trade-off',
  'Tech stack',
  'Front end',
  'Back end',
  'Release',
  'frameworks',
  'Tataridis Paris-Rafail.',
  'Hosting',
  'React 19, TypeScript, Vite, React Router, Tailwind CSS',
]);

/** Everything a visitor sees or hears that is written only in Latin letters. */
const latinOnly = (root: HTMLElement) => {
  const texts: string[] = [];
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) texts.push(walker.currentNode.textContent ?? '');
  for (const attribute of ['aria-label', 'alt', 'placeholder']) {
    root
      .querySelectorAll(`[${attribute}]`)
      .forEach((element) => texts.push(element.getAttribute(attribute) ?? ''));
  }
  return texts
    .map((text) => text.trim())
    .filter((text) => /[a-z]/i.test(text) && !/[\u0370-\u03ff]/.test(text) && !LATIN.has(text));
};

const internalLinks = (root: HTMLElement) =>
  [...root.querySelectorAll('a')]
    .filter((a) => !a.hasAttribute('hreflang') && !a.hasAttribute('download'))
    .map((a) => a.getAttribute('href') ?? '')
    .filter((href) => !href.startsWith('https://'));

afterEach(() => vi.unstubAllGlobals());

describe('Greek home page', () => {
  it('leaves no English behind, including the activity section', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({ ok: true, json: async () => githubStatsFixture }),
    );
    const { container } = greek(<App />);
    await screen.findByRole('img', { name: /ανά εβδομάδα/ });

    expect(latinOnly(container)).toEqual([]);
  });

  it('keeps every internal link on the Greek pages', () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(() => new Promise<Response>(() => {})),
    );
    const { container } = greek(<App />);

    for (const href of internalLinks(container)) {
      expect(href.startsWith('#') || href.startsWith(`${base}el/`), href).toBe(true);
    }
    expect(internalLinks(container)).toContain(`${base}el/projects/ever-after/`);
  });

  it('writes dates in Greek', () => {
    const weeks = weeklyTotals([[{ date: '2026-01-04', count: 1 }]], 'el');

    expect(weeks?.from).toBe('4 Ιανουαρίου 2026');
    greek(<WeeklyBars totals={[1]} from="α" to="β" />);
    expect(screen.getByRole('img')).toHaveAccessibleName(/^Contributions ανά εβδομάδα/);
  });

  it('reports form errors in Greek', async () => {
    const user = userEvent.setup();
    greek(<ContactSection />);

    await user.click(screen.getByRole('button', { name: 'Αποστολή μηνύματος' }));

    expect(screen.getByLabelText('Όνομα')).toHaveAccessibleDescription('Γράψτε το όνομά σας.');
    expect(screen.getByText('Γράψτε το email σας.')).toBeInTheDocument();
    expect(screen.getByText(/τουλάχιστον 10 χαρακτήρες/)).toBeInTheDocument();
  });
});

describe.each(['black-holes', 'ever-after'])('Greek %s case study', (slug) => {
  const study = getCaseStudy(slug, 'el')!;

  it('leaves no English behind', () => {
    const { container } = greek(<CaseStudy study={study} />);

    // The stack lists are tech names, some of them on their own.
    container.querySelector('[aria-labelledby="cs-stack"] dl')?.remove();
    expect(latinOnly(container)).toEqual([]);
  });

  it('links only to Greek pages, and back to its own card', () => {
    const { container } = greek(<CaseStudy study={study} />);

    for (const href of internalLinks(container)) {
      expect(href.startsWith(`${base}el/`), href).toBe(true);
    }
    expect(screen.getAllByRole('link', { name: 'Όλα τα έργα' })[0]).toHaveAttribute(
      'href',
      `${base}el/#project-${slug}`,
    );
  });
});
