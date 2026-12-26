import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { LanguageContext } from '../utils/language';
import { holdTheme, initTheme, releaseTheme, setTheme } from '../utils/theme';
import ThemeToggle from './ThemeToggle';

beforeEach(() => {
  localStorage.clear();
  initTheme();
  setTheme('dark');
});

describe('ThemeToggle', () => {
  it('says what it is and whether it is on', async () => {
    const user = userEvent.setup();
    render(<ThemeToggle />);
    const button = screen.getByRole('button', { name: 'Light theme' });
    expect(button).toHaveAttribute('aria-pressed', 'false');

    await user.click(button);

    expect(button).toHaveAttribute('aria-pressed', 'true');
    expect(document.documentElement.dataset.theme).toBe('light');
  });

  it('presses once for a held key', () => {
    render(<ThemeToggle />);
    const button = screen.getByRole('button', { name: 'Light theme' });

    // A cancelled keydown is one the browser turns into no click.
    expect(fireEvent.keyDown(button, { key: 'Enter' })).toBe(true);
    expect(fireEvent.keyDown(button, { key: 'Enter', repeat: true })).toBe(false);
  });

  it('shows the choice made while the page is still changing', async () => {
    const user = userEvent.setup();
    render(<ThemeToggle />);
    const button = screen.getByRole('button', { name: 'Light theme' });
    holdTheme();

    await user.click(button);

    expect(button).toHaveAttribute('aria-pressed', 'true');
    expect(document.documentElement.dataset.theme).toBe('dark');
    act(() => releaseTheme());
    expect(document.documentElement.dataset.theme).toBe('light');
  });

  it('shows its name beside the icon, for the row in the phone menu', () => {
    render(<ThemeToggle />);

    expect(screen.getByText('Light theme')).toBeInTheDocument();
  });

  it('speaks Greek on the Greek pages', () => {
    render(
      <LanguageContext value="el">
        <ThemeToggle />
      </LanguageContext>,
    );

    expect(screen.getByRole('button', { name: 'Φωτεινό θέμα' })).toBeInTheDocument();
  });
});
