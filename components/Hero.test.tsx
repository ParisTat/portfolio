import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import Hero from './Hero';

describe('Hero', () => {
  it('states the full-stack positioning and names the real stack', () => {
    render(<Hero />);

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(/full-stack engineer/i);
    expect(screen.getByText(/FastAPI/)).toBeInTheDocument();
    expect(screen.getByText(/Playwright/)).toBeInTheDocument();
  });

  it('gives the portrait a descriptive alt text', () => {
    render(<Hero />);

    expect(screen.getByRole('img')).toHaveAttribute('alt', 'Portrait of Tataridis Paris-Rafail');
  });

  it('links to the bundled cv.pdf and saves it under the configured name', () => {
    render(<Hero />);

    const link = screen.getByRole('link', { name: 'Download CV' });
    expect(link).toHaveAttribute('download', 'Paris_Rafail_Tataridis_CV.pdf');
    expect(link.getAttribute('href')).toMatch(/cv.*\.pdf$/);
  });
});
