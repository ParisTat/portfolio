import { act, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import GitHubActivity from './GitHubActivity';
import { githubStatsFixture } from './__fixtures__/githubStatsFixture';

const stubStats = (ok: boolean, body: unknown) =>
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok, json: () => Promise.resolve(body) }));

const settle = () => act(() => new Promise<void>((resolve) => setTimeout(resolve, 0)));

afterEach(() => vi.unstubAllGlobals());

describe('GitHubActivity', () => {
  it('shows the weekly bars from valid stats, without languages', async () => {
    stubStats(true, githubStatsFixture);

    render(<GitHubActivity />);

    expect(await screen.findByRole('heading', { name: 'Lately on GitHub' })).toBeInTheDocument();
    expect(
      screen.getByRole('img', { name: 'Contributions per week, oldest first: 11, 4' }),
    ).toBeInTheDocument();
    expect(screen.queryByText('TypeScript')).not.toBeInTheDocument();
  });

  it.each([
    ['the stats file is missing', false, undefined],
    ['the stats are invalid', true, { not: 'valid' }],
    ['there are no weeks', true, { ...githubStatsFixture, weeks: [] }],
  ])('renders nothing when %s', async (_case, ok, body) => {
    stubStats(ok, body);

    const { container } = render(<GitHubActivity />);
    await settle();

    expect(container).toBeEmptyDOMElement();
  });
});
