import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import * as smoothScroll from '../utils/smoothScroll';
import BackToTop from './BackToTop';

function setScrollY(value: number) {
  Object.defineProperty(window, 'scrollY', { value, writable: true, configurable: true });
}

function scrollPageTo(value: number) {
  act(() => {
    setScrollY(value);
    window.dispatchEvent(new Event('scroll'));
  });
}

// Role queries give aria-hidden elements an empty name, so find the (possibly hidden) button by label.
const getButton = () => screen.getByLabelText('Back to top');

describe('BackToTop', () => {
  beforeEach(() => {
    setScrollY(0);
    vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('is hidden and out of the tab order at the top of the page', () => {
    render(<BackToTop />);

    expect(getButton()).toHaveAttribute('aria-hidden', 'true');
    expect(getButton()).toHaveAttribute('tabindex', '-1');
  });

  it('appears after scrolling down and hides again near the top', () => {
    render(<BackToTop />);

    scrollPageTo(1200);
    expect(screen.getByRole('button', { name: 'Back to top' })).not.toHaveAttribute(
      'aria-hidden',
      'true',
    );
    expect(getButton()).toHaveAttribute('tabindex', '0');

    scrollPageTo(100);
    expect(getButton()).toHaveAttribute('aria-hidden', 'true');
  });

  it('steps aside on phones while the page goes down, yet stays reachable by keyboard', () => {
    render(<BackToTop />);

    scrollPageTo(2000);
    expect(getButton()).toHaveClass('max-md:opacity-0', 'max-md:focus-visible:opacity-100');
    expect(getButton()).toHaveAttribute('tabindex', '0');

    scrollPageTo(1800);
    expect(getButton()).not.toHaveClass('max-md:opacity-0');
  });

  it('is visible on mount when the page loads already scrolled down', () => {
    setScrollY(2000);
    render(<BackToTop />);

    expect(screen.getByRole('button', { name: 'Back to top' })).toBeInTheDocument();
  });

  it('glides to the top when clicked, taking focus with it', async () => {
    const user = userEvent.setup();
    const hero = document.body.appendChild(document.createElement('section'));
    hero.id = 'hero';
    render(<BackToTop />);
    scrollPageTo(1200);
    const glide = vi.spyOn(smoothScroll, 'glideTo');

    await user.click(screen.getByRole('button', { name: 'Back to top' }));

    expect(glide).toHaveBeenCalledWith(hero);
    hero.remove();
  });
});
