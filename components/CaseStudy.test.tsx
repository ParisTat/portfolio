import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { CaseStudy as CaseStudyData } from '../config/caseStudies';
import CaseStudy from './CaseStudy';

const study: CaseStudyData = {
  slug: 'demo',
  title: 'Demo project',
  summary: 'A short summary of the demo.',
  metaDescription: 'A description of the demo project that is long enough to be a real meta tag.',
  picture: {
    kind: 'screens',
    backdrop: '#000',
    screens: [{ src: '/demo.webp', alt: 'quizStudy' }],
  },
  facts: [{ value: '22', label: 'rule tests' }],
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
      'Decisions, and what they cost',
      'Tech stack',
      'Result',
      'What I would do next',
      'Links',
      expect.stringMatching(/^Next: /),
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
    expect(screen.getByText('React, TypeScript')).toBeInTheDocument();
    expect(screen.getByText('Firebase')).toBeInTheDocument();
  });

  it('links back to its own project card', () => {
    render(<CaseStudy study={study} />);

    const back = screen.getAllByRole('link', { name: 'All projects' });
    expect(back).toHaveLength(2);
    for (const link of back) {
      expect(link).toHaveAttribute('href', `${import.meta.env.BASE_URL}#project-demo`);
    }
  });

  it('shows the facts', () => {
    render(<CaseStudy study={study} />);

    expect(screen.getByText('22')).toBeInTheDocument();
    expect(screen.getByText('rule tests')).toBeInTheDocument();
  });

  it('offers the next case study and the contact section', () => {
    render(<CaseStudy study={{ ...study, slug: 'black-holes' }} />);

    expect(screen.getByRole('heading', { level: 2, name: 'Next: Ever After' })).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: 'Read the case study for Ever After' }),
    ).toHaveAttribute('href', `${import.meta.env.BASE_URL}projects/ever-after/`);
    expect(screen.getByRole('link', { name: 'Contact me' })).toHaveAttribute(
      'href',
      `${import.meta.env.BASE_URL}#contact`,
    );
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

  it('shows the project image and no "coming soon" placeholder', () => {
    render(<CaseStudy study={study} />);

    expect(
      screen.getByRole('img', { name: 'Quiz page of the black holes site' }),
    ).toBeInTheDocument();
    expect(screen.queryByText(/coming soon/i)).not.toBeInTheDocument();
  });
});
