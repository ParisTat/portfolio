import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import ExperienceSection from './ExperienceSection';

describe('ExperienceSection', () => {
  it('renders nothing when there are no entries', () => {
    const { container } = render(<ExperienceSection entries={[]} />);

    expect(container).toBeEmptyDOMElement();
  });

  it('renders entries when provided', () => {
    render(
      <ExperienceSection
        entries={[{ role: 'Engineer', company: 'Acme', period: '2024', highlights: ['Shipped X'] }]}
      />,
    );

    expect(screen.getByRole('heading', { name: /experience/i })).toBeInTheDocument();
    expect(screen.getByText('Shipped X')).toBeInTheDocument();
  });
});
