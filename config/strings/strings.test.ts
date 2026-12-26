import { describe, expect, it } from 'vitest';
import { getCaseStudies } from '../caseStudies';
import { greekCaseStudies } from '../caseStudies.el';
import { projects } from '../projects';
import { el } from './el';
import { en } from './en';

/** Every leaf as `path -> value`, with functions called so their text can be checked too. */
const leaves = (value: unknown, path = ''): [string, string][] => {
  if (typeof value === 'string') return [[path, value]];
  if (typeof value === 'function') return [[path, String((value as (x: string) => string)('7'))]];
  return Object.entries(value as object).flatMap(([key, child]) => leaves(child, `${path}.${key}`));
};

const GREEK = /[\u0370-\u03ff]/;
// Terms Greek developers use as they are, and names.
const SAME_IN_BOTH = new Set([
  '.hero.title',
  '.header.links.ai',
  '.hero.orbs.0',
  '.hero.orbs.1',
  '.contact.email',
  '.contact.emailPlaceholder',
  '.caseStudy.stack',
  '.caseStudy.tradeoff',
  '.stack.rows.0.area',
  '.stack.rows.0.tools',
  '.stack.rows.1.area',
  '.stack.rows.1.tools',
  '.stack.rows.2.tools',
  '.stack.rows.4.tools',
  '.stack.rows.4.area',
  '.stack.rows.5.area',
  '.stack.rows.5.tools',
  '.ai.steps.2.step',
  '.ai.steps.3.step',
]);

describe('UI strings', () => {
  it('have the same shape in both languages', () => {
    expect(leaves(el).map(([path]) => path)).toEqual(leaves(en).map(([path]) => path));
  });

  it('are all filled in, and written in Greek unless they are a name or a tech term', () => {
    for (const [path, text] of leaves(el)) {
      expect(text.trim(), path).not.toBe('');
      if (!SAME_IN_BOTH.has(path)) expect(text, path).toMatch(GREEK);
    }
  });

  it('describe every project', () => {
    for (const { slug } of projects) {
      expect(el.projects.descriptions[slug as keyof typeof el.projects.descriptions]).toMatch(
        GREEK,
      );
    }
  });
});

describe('case study copy', () => {
  const english = getCaseStudies('en');
  const greek = getCaseStudies('el');

  it('has the same pages, pictures and number of items in Greek', () => {
    expect(greek.map((s) => [s.slug, s.picture])).toEqual(english.map((s) => [s.slug, s.picture]));
    for (const [index, study] of greek.entries()) {
      // Optional, and merged over the English: a missing Greek note would show the English one.
      const own = greekCaseStudies[study.slug as keyof typeof greekCaseStudies];
      expect('linksNote' in own, study.slug).toBe('linksNote' in english[index]);
      expect(leaves({ ...study, picture: {} }).map(([path]) => path)).toEqual(
        leaves({ ...english[index], picture: {} }).map(([path]) => path),
      );
      expect(study.links.map((link) => link.href)).toEqual(
        english[index].links.map((link) => link.href),
      );
      expect(study.facts.map((fact) => fact.value)).toEqual(
        english[index].facts.map((fact) => fact.value),
      );
    }
  });

  it('is written in Greek', () => {
    for (const study of greek) {
      const prose = [study.title, study.summary, study.metaDescription, study.linksNote ?? 'α'];
      prose.push(...study.problem, ...study.role, ...study.result, ...study.next);
      for (const decision of study.decisions) {
        prose.push(decision.title, decision.choice, decision.tradeoff);
      }
      for (const text of prose) expect(text).toMatch(GREEK);
      expect(study.metaDescription.length).toBeLessThanOrEqual(200);
    }
  });
});

/** Wording Paris chose himself: changed only when he asks. */
describe('the copy Paris decided', () => {
  it('reads as he wrote it in Greek', () => {
    expect(el.hero.intro).toBe(
      'Με λένε Πάρι. Η διπλωματική μου ήταν πάνω στις μαύρες τρύπες. Πλέον εργάζομαι ως full-stack engineer. Ασχολούμαι με όλα, από τις βάσεις δεδομένων ως το\u00a0interface.',
    );
    expect(el.projects.heading).toBe('Μερικά από τα προσωπικά μου έργα');
    expect(el.projects.readCaseStudy).toBe('Διαβάστε τη δομή του');
    expect(el.projects.descriptions.talentpool).toContain('Υπάρχει και ως PWA εφαρμογή.');
    expect(el.projects.descriptions.talentpool).toContain('διαχείριση αγγελιών και αιτήσεων.');
    expect(el.work.areas[0].text).toBe(
      'Μετέτρεψα την εφαρμογή των εκπαιδευομένων σε αμιγώς React, έγραψα τα unit tests της και δουλεύω και στο .NET και SQL Server κομμάτι της.',
    );
    expect(el.work.areas[2].text).toBe(
      'Φτιάχνω αναφορές με τα στοιχεία που χρειάζεται κάθε ομάδα, με βάση τη στατιστική και τα εφαρμοσμένα μαθηματικά που σπούδασα.',
    );
    expect(el.ai.steps[2].who).toBe('Οι AI agents επισημαίνουν προβλήματα, αποφασίζω εγώ');
    expect(el.work.intro).toContain('Ακολουθεί μια γενική περιγραφή των αρμοδιοτήτων μου.');
  });

  it('reads as he wrote it in English', () => {
    expect(en.hero.intro).toBe(
      "I'm Paris. My thesis was on black holes. Now I'm a full-stack engineer, working on everything from the database to the\u00a0interface.",
    );
    expect(en.projects.heading).toBe('Some of my personal projects');
    expect(en.projects.readCaseStudy).toBe('Read the case study');
    expect(en.projects.descriptions.talentpool).toContain('Also available as a PWA.');
    expect(en.work.intro).toContain('Here is what I do there, in general terms.');
    expect(en.work.areas[2].text).toBe(
      'I build the reports each team needs, drawing on the statistics and applied maths I studied.',
    );
    expect(en.projects.descriptions.talentpool).toContain(
      'job posting and application management.',
    );
    expect(en.contact.send).toBe('Send message');
  });

  it.each([
    ['Greek', el],
    ['English', en],
  ])('lists Razor and calls nobody junior in %s', (_language, strings) => {
    expect(strings.stack.rows[0].tools).toBe('React, TypeScript, Razor, Vite, Tailwind CSS');
    expect(strings.work.intro).not.toMatch(/junior/i);
    expect(strings.work.intro).toContain('full-stack software engineer');
    expect(strings.stack.rows[5].tools).toBe('GitHub Actions, IIS');
  });
});
