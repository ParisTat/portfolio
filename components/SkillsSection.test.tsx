import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import SkillsSection from './SkillsSection';
import { skillGroups } from '../config/skills';

describe('SkillsSection', () => {
  it('renders one heading per skill group and lists each skill', () => {
    render(<SkillsSection />);

    for (const group of skillGroups) {
      expect(screen.getByRole('heading', { name: group.title })).toBeInTheDocument();
    }
    expect(screen.getByText('FastAPI')).toBeInTheDocument();
    expect(screen.getByText('Playwright')).toBeInTheDocument();
  });
});
