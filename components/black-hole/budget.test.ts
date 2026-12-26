import { describe, expect, it } from 'vitest';
import { createFrameBudget } from './budget';

const feed = (judge: ReturnType<typeof createFrameBudget>, ms: number, count: number) =>
  Array.from({ length: count }, () => judge(ms)).filter(Boolean);

describe('createFrameBudget', () => {
  it('leaves a fast device alone, also if it slows down later', () => {
    const judge = createFrameBudget();

    expect(feed(judge, 16, 20)).toEqual([]);
    expect(feed(judge, 500, 40)).toEqual([]);
  });

  it('lowers the resolution after 20 slow frames, then stops after 20 more', () => {
    const judge = createFrameBudget();

    expect(feed(judge, 90, 19)).toEqual([]);
    expect(judge(90)).toBe('lower');
    expect(feed(judge, 90, 19)).toEqual([]);
    expect(judge(90)).toBe('stop');
    expect(feed(judge, 90, 40)).toEqual([]);
  });

  it('keeps animating when the lower resolution is fast enough', () => {
    const judge = createFrameBudget();
    feed(judge, 90, 20);

    expect(feed(judge, 33, 60)).toEqual([]);
  });

  it('judges the average, and ignores gaps left by a suspended tab', () => {
    const judge = createFrameBudget();

    expect(feed(judge, 5000, 30)).toEqual([]);
    feed(judge, 16, 15);
    expect(feed(judge, 150, 5)).toEqual([]);
  });
});
