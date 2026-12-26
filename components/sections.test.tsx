import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { en } from '../config/strings/en';
import AiSection from './AiSection';
import StackSection from './StackSection';
import WorkSection from './WorkSection';

describe('StackSection', () => {
  it('lists every area with where it was used', () => {
    render(<StackSection />);

    expect(screen.getByRole('heading', { name: 'What I use, and where' })).toBeInTheDocument();
    expect(screen.getAllByRole('listitem')).toHaveLength(en.stack.rows.length);
    expect(screen.getByText('C#, .NET, REST APIs')).toBeInTheDocument();
  });
});

describe('WorkSection', () => {
  it('describes the four areas of the day job', () => {
    render(<WorkSection />);

    expect(screen.getAllByRole('heading', { level: 3 }).map((h) => h.textContent)).toEqual([
      'Product',
      'Servers and data',
      'Reporting',
      'Clients',
    ]);
  });
});

describe('AiSection', () => {
  it('shows the four steps, the certificates and the LinkedIn link', () => {
    render(<AiSection />);

    expect(screen.getByRole('heading', { name: 'How I work with AI' })).toBeInTheDocument();
    for (const step of ['Plan', 'Build', 'Review', 'Ship']) {
      expect(screen.getByText(step)).toBeInTheDocument();
    }
    expect(screen.getByText('Claude 101, Anthropic')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /more on linkedin/i })).toHaveAttribute(
      'rel',
      'noopener noreferrer',
    );
  });
});
