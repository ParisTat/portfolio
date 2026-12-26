import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createSweep } from './heroSweep';

const box = (left: number, top: number, width: number, height: number) => () =>
  ({ left, top, width, height, right: left + width, bottom: top + height }) as DOMRect;

let hero: HTMLElement;
const find = (selector: string) => document.querySelector<HTMLElement>(selector)!;
const front = (radius: number, progress = 0.5) => ({
  scene: 'sun' as const,
  progress,
  x: 700,
  y: 300,
  radius,
});

beforeEach(() => {
  document.body.innerHTML = `
    <header></header>
    <main>
      <section class="hero"><div class="wrap"><h1>Title</h1></div>
        <span class="orb"></span><button class="hero-pause"></button></section>
      <section id="projects"></section>
    </main>`;
  hero = find('.hero');
  hero.getBoundingClientRect = box(0, 65, 1000, 600);
  find('header').getBoundingClientRect = box(0, 0, 1000, 65);
  find('.wrap').getBoundingClientRect = box(100, 165, 500, 300);
  find('.orb').getBoundingClientRect = box(750, 355, 40, 20);
  find('.hero-pause').getBoundingClientRect = box(900, 600, 44, 44);
  find('#projects').getBoundingClientRect = box(0, 665, 1000, 800);
});

afterEach(() => (document.body.innerHTML = ''));

const looks = () => ['header', '.orb', '.hero-pause', '#projects'].map((s) => find(s).dataset.look);
const ghost = () => document.querySelector<HTMLElement>('.hero-ghost');

describe('createSweep', () => {
  it('keeps everything in the old colours until the ring arrives', () => {
    createSweep(hero).start('dark');

    expect(looks()).toEqual(['dark', 'dark', 'dark', 'dark']);
    expect(ghost()).toHaveTextContent('Title');
    expect(ghost()?.dataset.look).toBe('dark');
    expect(ghost()).toHaveAttribute('aria-hidden', 'true');
    expect(ghost()).toHaveAttribute('inert');
    expect(find('.wrap').style.clipPath).toBe('circle(0px)');
  });

  it('changes each thing as the ring reaches it, and cuts the text along the ring', () => {
    const sweep = createSweep(hero);
    sweep.start('dark');

    // From the star (700, 300 in the hero): the orb is 70px away, the header 300px.
    sweep.follow(front(100));
    expect(looks()).toEqual(['dark', 'light', 'dark', 'dark']);
    expect(find('.wrap').style.clipPath).toBe('circle(100px at 600px 200px)');
    expect(ghost()?.style.clipPath).toContain('evenodd');

    sweep.follow(front(310));
    expect(looks()).toEqual(['light', 'light', 'light', 'light']);
  });

  it('leaves nothing behind when the ring is done', () => {
    const sweep = createSweep(hero);
    sweep.start('light');

    sweep.follow(front(2000, 1));

    expect(looks()).toEqual([undefined, undefined, undefined, undefined]);
    expect(ghost()).toBeNull();
    expect(find('.wrap').style.clipPath).toBe('');
  });

  it('starts over, with one copy, when switched again on the way', () => {
    const sweep = createSweep(hero);
    sweep.start('dark');

    sweep.start('light');

    expect(document.querySelectorAll('.hero-ghost')).toHaveLength(1);
    expect(ghost()?.dataset.look).toBe('light');
  });

  it('ignores the ring when it has not started', () => {
    createSweep(hero).follow(front(100));

    expect(looks()).toEqual([undefined, undefined, undefined, undefined]);
    expect(ghost()).toBeNull();
  });
});
