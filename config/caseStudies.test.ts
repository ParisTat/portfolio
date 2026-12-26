import { describe, expect, it } from 'vitest';
import { greekCaseStudies } from './caseStudies.el';
import { caseStudies, caseStudyPath, getCaseStudies, getCaseStudy } from './caseStudies';

// Words and shapes that must never reach the public site: both products are private repos.
const FORBIDDEN = [
  /github\.com\/ParisTat\/(ever-after|wedding-site)/i,
  /github\.com\/POULISISPER/i,
  /web\.app/i,
  /firebaseapp\.com/i,
  /firebaseio\.com/i,
  /AIza[0-9A-Za-z_-]{20,}/,
  /\.env/i,
];

describe('caseStudies config', () => {
  it('defines the black-holes and ever-after case studies with unique slugs', () => {
    const slugs = caseStudies.map((study) => study.slug);

    expect(slugs).toEqual(['black-holes', 'ever-after']);
    expect(new Set(slugs).size).toBe(slugs.length);
  });

  it.each(caseStudies.map((study) => [study.slug, study] as const))(
    '%s has every required section filled in',
    (_slug, study) => {
      expect(study.title.trim()).not.toBe('');
      expect(study.summary.trim()).not.toBe('');
      expect(study.metaDescription.length).toBeGreaterThan(50);
      expect(study.metaDescription.length).toBeLessThanOrEqual(200);
      expect(study.picture.kind).toMatch(/^(diagram|screens)$/);
      expect(study.facts).toHaveLength(4);
      expect(study.problem.length).toBeGreaterThan(0);
      expect(study.role.length).toBeGreaterThan(0);
      expect(study.result.length).toBeGreaterThan(0);
      expect(study.next.length).toBeGreaterThan(0);
      expect(study.stack.length).toBeGreaterThan(0);
      for (const group of study.stack) {
        expect(group.label.trim()).not.toBe('');
        expect(group.items.length).toBeGreaterThan(0);
      }
    },
  );

  it.each(caseStudies.map((study) => [study.slug, study] as const))(
    '%s lists 3 to 5 decisions, each with a trade-off',
    (_slug, study) => {
      expect(study.decisions.length).toBeGreaterThanOrEqual(3);
      expect(study.decisions.length).toBeLessThanOrEqual(5);
      for (const decision of study.decisions) {
        expect(decision.title.trim()).not.toBe('');
        expect(decision.choice.trim()).not.toBe('');
        expect(decision.tradeoff.trim()).not.toBe('');
      }
    },
  );

  it.each(caseStudies.map((study) => [study.slug, study] as const))(
    '%s only links to https URLs',
    (_slug, study) => {
      for (const link of study.links) {
        expect(link.href).toMatch(/^https:\/\//);
        expect(link.label.trim()).not.toBe('');
      }
    },
  );

  it.each(caseStudies.map((study) => [study.slug, study] as const))(
    '%s copy contains no private identifiers or links',
    (_slug, study) => {
      const text = JSON.stringify([study, getCaseStudies('el').find((s) => s.slug === study.slug)]);
      for (const pattern of FORBIDDEN) {
        expect(text).not.toMatch(pattern);
      }
    },
  );

  it('looks a case study up by slug and returns undefined for an unknown slug', () => {
    expect(getCaseStudy('ever-after')?.slug).toBe('ever-after');
    expect(getCaseStudy('nope')).toBeUndefined();
  });

  it('builds the page path under the Vite base URL', () => {
    expect(caseStudyPath('black-holes')).toBe(`${import.meta.env.BASE_URL}projects/black-holes/`);
  });
});

describe('claims about Ever After', () => {
  const english = caseStudies.find((study) => study.slug === 'ever-after')!;
  const greek = greekCaseStudies['ever-after'];

  it.each([
    ['English', english],
    ['Greek', greek],
  ])('counts 28 rule tests and promises no release history in %s', (_language, study) => {
    const text = JSON.stringify(study);

    expect(study.facts[0].value).toBe('28');
    expect(study.decisions[1].choice).toMatch(/^28 test cases/);
    expect(text).not.toMatch(/tagged releases|changelog|versioned product|semantic version/i);
    expect(text).not.toContain('προϊόν με εκδόσεις');
  });

  it('explains why there are no links', () => {
    expect(english.linksNote).toBe(
      "The code is private because it is a commercial product. I don't link live sites, to protect the couples and their guests. I am happy to walk through the code in an interview.",
    );
    expect(greek.linksNote).toBe(
      'Ο κώδικας είναι ιδιωτικός, γιατί πρόκειται για εμπορικό προϊόν. Δεν βάζω συνδέσμους προς live ιστότοπους, για να προστατεύονται τα ζευγάρια και οι καλεσμένοι τους. Ευχαρίστως παρουσιάζω τον κώδικα σε συνέντευξη.',
    );
  });
});
