import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { CaseStudy as CaseStudyData } from '../config/caseStudies';
import CaseStudy from './CaseStudy';

const study: CaseStudyData = {
  slug: 'demo',
  title: 'Demo project',
  summary: 'A short summary of the demo.',
  metaDescription: 'A description of the demo project that is long enough to be a real meta tag.',
  imageUrl: 'https://example.com/demo.png',
  imageAlt: 'The demo project home page',
  problem: ['First problem paragraph.', 'Second problem paragraph.'],
  role: ['I built the whole thing.'],
  decisions: [
    { title: 'Use plain files', choice: 'Plain files only.', tradeoff: 'No type checking.' },
    { title: 'Validate in rules', choice: 'Rules reject bad data.', tradeoff: 'Slower CI.' },
    { title: 'Tag releases', choice: 'Releases are tags.', tradeoff: 'More manual steps.' },
  ],
  stack: [
    { label: 'Front end', items: ['React', 'TypeScript'] },
    { label: 'Back end', items: ['Firebase'] },
  ],
  result: ['It shipped.'],
  next: ['Add end-to-end tests.'],
  links: [{ label: 'Live site', href: 'https://example.com/live' }],
};

describe('CaseStudy', () => {
  it('renders exactly one h1 with the project title', () => {
    render(<CaseStudy study={study} />);

    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    expect(screen.getByRole('heading', { level: 1, name: 'Demo project' })).toBeInTheDocument();
  });

  it('exposes banner, main and contentinfo landmarks', () => {
    render(<CaseStudy study={study} />);

    expect(screen.getByRole('banner')).toBeInTheDocument();
    expect(screen.getAllByRole('main')).toHaveLength(1);
    expect(screen.getByRole('contentinfo')).toBeInTheDocument();
  });

  it('renders the sections in order as h2 headings', () => {
    render(<CaseStudy study={study} />);

    const headings = screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent);
    expect(headings).toEqual([
      'Problem',
      'My role',
      'Approach and key decisions',
      'Tech stack',
      'Result and what I would do next',
      'Links',
    ]);
  });

  it('renders every decision with its trade-off', () => {
    render(<CaseStudy study={study} />);

    for (const decision of study.decisions) {
      const heading = screen.getByRole('heading', { level: 3, name: decision.title });
      const item = heading.closest('li');
      expect(item).not.toBeNull();
      expect(within(item as HTMLElement).getByText(decision.choice)).toBeInTheDocument();
      expect(within(item as HTMLElement).getByText(decision.tradeoff)).toBeInTheDocument();
      expect(within(item as HTMLElement).getByText(/trade-off/i)).toBeInTheDocument();
    }
  });

  it('groups the tech stack by label', () => {
    render(<CaseStudy study={study} />);

    expect(screen.getByText('Front end')).toBeInTheDocument();
    expect(screen.getByText('React')).toBeInTheDocument();
    expect(screen.getByText('Firebase')).toBeInTheDocument();
  });

  it('links back to the projects section of the home page', () => {
    render(<CaseStudy study={study} />);

    const back = screen.getAllByRole('link', { name: /back to projects/i });
    expect(back.length).toBeGreaterThan(0);
    for (const link of back) {
      expect(link.getAttribute('href')).toMatch(/#projects$/);
    }
  });

  it('opens external links in a new tab safely', () => {
    render(<CaseStudy study={study} />);

    const link = screen.getByRole('link', { name: /live site/i });
    expect(link).toHaveAttribute('href', 'https://example.com/live');
    expect(link).toHaveAttribute('target', '_blank');
    expect(link).toHaveAttribute('rel', 'noopener noreferrer');
  });

  it('omits the Links section when there are no links', () => {
    render(<CaseStudy study={{ ...study, links: [] }} />);

    expect(screen.queryByRole('heading', { level: 2, name: 'Links' })).not.toBeInTheDocument();
  });

  it('shows the project image and a marked spot for real screenshots', () => {
    render(<CaseStudy study={study} />);

    expect(screen.getByRole('img', { name: 'The demo project home page' })).toBeInTheDocument();
    expect(screen.getByTestId('screenshots-placeholder')).toHaveTextContent(/screenshots/i);
  });
});
