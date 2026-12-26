import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { publishHeroMotion } from '../utils/heroMotion';
import Header from './Header';

const menuButton = () => screen.getByRole('button', { name: /^(open|close) menu$/i });
const nav = () => screen.getByRole('navigation', { name: 'Main' });

describe('Header', () => {
  it('shows the name and one navigation with a link per section', () => {
    render(<Header />);

    expect(screen.getByRole('link', { name: 'Paris Tataridis' })).toHaveAttribute('href', '#hero');
    expect(screen.getAllByRole('navigation')).toHaveLength(1);
    expect(
      within(nav())
        .getAllByRole('link')
        .map((a) => a.getAttribute('href')),
    ).toEqual(['#projects', '#stack', '#experience', '#ai', '#contact']);
  });

  it('points the links at the home page when used elsewhere', () => {
    render(<Header slug="ever-after" />);
    const base = import.meta.env.BASE_URL;

    expect(screen.getByRole('link', { name: 'Paris Tataridis' })).toHaveAttribute('href', base);
    expect(screen.getByRole('link', { name: 'Stack' })).toHaveAttribute('href', `${base}#stack`);
  });

  it('keeps the menu closed and its links out of reach until asked', () => {
    render(<Header />);

    expect(menuButton()).toHaveAttribute('aria-expanded', 'false');
    expect(menuButton()).toHaveAttribute('aria-controls', nav().id);
    // Tailwind's `hidden` is display:none, which removes the links from the tab order.
    expect(nav()).toHaveClass('hidden');
  });

  it('opens and closes with the menu button', async () => {
    const user = userEvent.setup();
    render(<Header />);

    await user.click(menuButton());
    expect(menuButton()).toHaveAttribute('aria-expanded', 'true');
    expect(nav()).not.toHaveClass('hidden');

    await user.click(menuButton());
    expect(menuButton()).toHaveAttribute('aria-expanded', 'false');
  });

  it('says whether the menu button opens or closes, and shows a different icon', async () => {
    const user = userEvent.setup();
    render(<Header />);
    const icon = () => menuButton().querySelector('path')?.getAttribute('d');
    const closedIcon = icon();
    expect(menuButton()).toHaveAccessibleName('Open menu');

    await user.click(menuButton());

    expect(menuButton()).toHaveAccessibleName('Close menu');
    expect(icon()).not.toBe(closedIcon);
  });

  it('closes on a tap outside the header, not on one inside', async () => {
    const user = userEvent.setup();
    render(
      <>
        <Header />
        <p>page text</p>
      </>,
    );
    await user.click(menuButton());
    await user.click(screen.getByRole('navigation', { name: 'Main' }));
    expect(menuButton()).toHaveAttribute('aria-expanded', 'true');

    await user.click(screen.getByText('page text'));

    expect(menuButton()).toHaveAttribute('aria-expanded', 'false');
  });

  it('closes on Escape and returns focus to the menu button', async () => {
    const user = userEvent.setup();
    render(<Header />);
    await user.click(menuButton());
    await user.tab();

    await user.keyboard('{Escape}');

    expect(menuButton()).toHaveAttribute('aria-expanded', 'false');
    expect(menuButton()).toHaveFocus();
  });

  it('closes when focus moves out of the header', async () => {
    const user = userEvent.setup();
    render(
      <>
        <Header />
        <button type="button">Outside</button>
      </>,
    );
    await user.click(menuButton());

    // Through the five links and the theme switch: still inside the header.
    for (let step = 0; step < 6; step += 1) await user.tab();
    expect(menuButton()).toHaveAttribute('aria-expanded', 'true');

    await user.tab();
    expect(screen.getByRole('button', { name: 'Outside' })).toHaveFocus();
    expect(menuButton()).toHaveAttribute('aria-expanded', 'false');
  });

  it('closes on the theme switch, so that the hero can be seen, keeping focus on the button', async () => {
    const user = userEvent.setup();
    render(<Header />);
    await user.click(menuButton());

    await user.click(screen.getByRole('button', { name: 'Light theme' }));

    expect(menuButton()).toHaveAttribute('aria-expanded', 'false');
    expect(menuButton()).toHaveFocus();
  });

  // Some Chrome versions (133 on Android) read the header's negative scroll margin as out of view,
  // so a plain `focus()` there scrolls the page down.
  it.each(['the theme switch', 'Escape'])(
    'gives focus back to the menu button without scrolling after %s',
    async (how) => {
      const user = userEvent.setup();
      render(<Header />);
      await user.click(menuButton());
      await user.tab();
      const focus = vi.spyOn(menuButton(), 'focus');

      if (how === 'Escape') await user.keyboard('{Escape}');
      else await user.click(screen.getByRole('button', { name: 'Light theme' }));

      expect(focus).toHaveBeenCalledWith({ preventScroll: true });
    },
  );

  it.each(['Paris Tataridis', 'English'])('closes on a tap on %s in the bar', async (name) => {
    const user = userEvent.setup();
    window.history.replaceState(null, '', '#stack');
    render(<Header />);
    await user.click(menuButton());

    await user.click(screen.getByRole('link', { name }));

    expect(menuButton()).toHaveAttribute('aria-expanded', 'false');
    window.history.replaceState(null, '', '/');
  });

  it('closes when a link is followed', async () => {
    const user = userEvent.setup();
    render(<Header />);
    await user.click(menuButton());

    await user.click(screen.getByRole('link', { name: 'Stack' }));

    expect(menuButton()).toHaveAttribute('aria-expanded', 'false');
  });
});

describe('Header on phones', () => {
  it('dims the page behind the open menu and closes on a tap there', async () => {
    const user = userEvent.setup();
    const { container } = render(<Header />);
    expect(container.querySelector('.menu-scrim')).toBeNull();

    await user.click(menuButton());
    await user.click(container.querySelector('.menu-scrim')!);

    expect(menuButton()).toHaveAttribute('aria-expanded', 'false');
    expect(container.querySelector('.menu-scrim')).toBeNull();
  });

  it('offers to pause only while the hero has an animation', async () => {
    const user = userEvent.setup();
    const toggle = vi.fn();
    render(<Header />);
    const row = () => nav().querySelector('.menu-motion');
    expect(row()).toBeNull();

    act(() => publishHeroMotion({ running: true, toggle }));
    await user.click(menuButton());
    expect(row()).toHaveTextContent('Pause motion');
    await user.click(row()!);
    expect(toggle).toHaveBeenCalledOnce();
    expect(menuButton()).toHaveAttribute('aria-expanded', 'false');

    act(() => publishHeroMotion({ running: false, toggle }));
    expect(row()).toHaveTextContent('Play motion');
    act(() => publishHeroMotion(null));
    expect(row()).toBeNull();
  });
});
