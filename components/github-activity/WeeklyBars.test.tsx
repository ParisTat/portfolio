import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import WeeklyBars from './WeeklyBars';
import { WEEKS_SHOWN, weeklyTotals } from './weeklyTotals';

const week = (date: string, ...counts: number[]) => counts.map((count) => ({ date, count }));

describe('weeklyTotals', () => {
  it('adds up each of the last 17 weeks and names the range', () => {
    const weeks = Array.from({ length: 20 }, (_, i) =>
      week(`2026-01-${String(i + 1).padStart(2, '0')}`, i, 1),
    );

    const result = weeklyTotals(weeks);

    expect(result?.totals).toHaveLength(WEEKS_SHOWN);
    expect(result?.totals[0]).toBe(4);
    expect(result?.from).toBe('4 January 2026');
    expect(result?.to).toBe('20 January 2026');
  });

  it('returns null when there are no days', () => {
    expect(weeklyTotals([[]])).toBeNull();
  });
});

describe('WeeklyBars', () => {
  it('draws one bar per week, readable before it has been seen', () => {
    const { container } = render(<WeeklyBars totals={[0, 10, 5]} from="a" to="b" />);
    const bars = [...container.querySelectorAll<HTMLElement>('i')];

    expect(bars.map((bar) => bar.style.height)).toEqual(['0%', '84%', '42%']);
    expect(screen.getByRole('img')).not.toHaveClass('lit');
    expect(screen.getByText('a')).toBeInTheDocument();
  });
});
