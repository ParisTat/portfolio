import { render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import App from './App';

afterEach(() => vi.unstubAllGlobals());

describe('App', () => {
  it('renders the sections in order and only requests the stats snapshot', () => {
    const fetchMock = vi.fn(() => new Promise<Response>(() => {}));
    vi.stubGlobal('fetch', fetchMock);

    render(<App />);

    expect(screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent)).toEqual([
      'Some of my personal projects',
      'What I use, and where',
      "Most of my work isn't on GitHub",
      'How I work with AI',
      "Let's talk",
    ]);
    expect(fetchMock.mock.calls).toEqual([
      [`${import.meta.env.BASE_URL}github-stats.json`, expect.anything()],
    ]);
  });
});
