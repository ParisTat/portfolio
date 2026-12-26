import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { caseStudies } from '../config/caseStudies';
import { projects } from '../config/projects';
import { LanguageContext } from '../utils/language';
import ProjectsSection from './ProjectsSection';

const card = (title: string) =>
  within(screen.getByRole('heading', { level: 3, name: title }).closest('article') as HTMLElement);

describe('ProjectsSection', () => {
  it('renders one anchored card per project', () => {
    const { container } = render(<ProjectsSection />);

    expect(
      screen.getByRole('heading', { level: 2, name: 'Some of my personal projects' }),
    ).toBeInTheDocument();
    expect([...container.querySelectorAll('article')].map((a) => a.id)).toEqual([
      'project-ever-after',
      'project-black-holes',
      'project-talentpool',
    ]);
  });

  it('marks each picture with its slug for the page transition', () => {
    const { container } = render(<ProjectsSection />);

    expect(
      [...container.querySelectorAll<HTMLElement>('[data-shot]')].map((e) => e.dataset.shot),
    ).toEqual(projects.map((project) => project.slug));
  });

  it('shows the quiz in Greek on the Greek page', () => {
    const src = () => document.querySelector('[data-shot="black-holes"] img')!.getAttribute('src');
    const english = render(<ProjectsSection />);
    const inEnglish = src();
    english.unmount();

    render(
      <LanguageContext value="el">
        <ProjectsSection />
      </LanguageContext>,
    );

    expect(src()).toContain('black-holes-quiz-el');
    expect(inEnglish).not.toContain('quiz-el');
  });

  it('links to a case study exactly for the projects that have one', () => {
    render(<ProjectsSection />);

    expect(
      projects
        .filter((p) => p.hasCaseStudy)
        .map((p) => p.slug)
        .sort(),
    ).toEqual(caseStudies.map((study) => study.slug).sort());
    expect(
      card('Ever After').getByRole('link', { name: 'Read the case study for Ever After' }),
    ).toHaveAttribute('href', `${import.meta.env.BASE_URL}projects/ever-after/`);
    expect(card('TalentPool').queryByRole('link', { name: /case study/i })).not.toBeInTheDocument();
  });

  it('offers only the source for TalentPool and no APK', () => {
    render(<ProjectsSection />);

    const links = card('TalentPool').getAllByRole('link');
    expect(links).toHaveLength(1);
    expect(links[0]).toHaveAccessibleName('Source code for TalentPool (opens in a new tab)');
    expect(links[0]).toHaveAttribute('rel', 'noopener noreferrer');
    expect(screen.queryByRole('link', { name: /apk/i })).not.toBeInTheDocument();
  });

  it('describes the diagram and the screenshots', () => {
    render(<ProjectsSection />);

    expect(card('Ever After').getAllByRole('img', { name: /security rules/i })).toHaveLength(2);
    expect(card('Black Holes').getByRole('img', { name: /quiz page/i })).toBeInTheDocument();
  });
});
