import React, { useEffect, useRef, useState } from 'react';
import { useHeroMotion } from '../utils/heroMotion';
import { homePath, useLang, useStrings } from '../utils/language';
import LanguageSwitch from './LanguageSwitch';
import ThemeToggle from './ThemeToggle';

const SECTIONS = ['projects', 'stack', 'experience', 'ai', 'contact'] as const;

interface HeaderProps {
  /** The case study on screen. None on the home page, where the sections live. */
  slug?: string;
}

const Header: React.FC<HeaderProps> = ({ slug }) => {
  const lang = useLang();
  const strings = useStrings();
  const t = strings.header;
  const motion = useHeroMotion();
  const home = slug ? homePath(lang) : '';
  const [isOpen, setIsOpen] = useState(false);
  const headerRef = useRef<HTMLElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      setIsOpen(false);
      buttonRef.current?.focus({ preventScroll: true });
    };
    // A tap on the page does not always move focus (Safari, plain text), so blur is not enough.
    const handlePointer = (event: PointerEvent) => {
      if (!headerRef.current?.contains(event.target as Node)) setIsOpen(false);
    };
    document.addEventListener('keydown', handleKey);
    document.addEventListener('pointerdown', handlePointer);
    return () => {
      document.removeEventListener('keydown', handleKey);
      document.removeEventListener('pointerdown', handlePointer);
    };
  }, [isOpen]);

  return (
    // eslint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-static-element-interactions -- only watches clicks bubbling from links, which Enter fires too
    <header
      ref={headerRef}
      className="site-header"
      // Any link in the bar or the menu, also one that only scrolls this page, and the theme
      // switch, so that the hero can be seen changing.
      onClick={(event) => {
        const used = (event.target as Element).closest('a, .theme-toggle, .menu-motion');
        if (!used) return;
        // The switch is about to be hidden with the menu: keep focus on what opens it.
        if (isOpen && used.matches('button')) buttonRef.current?.focus({ preventScroll: true });
        setIsOpen(false);
      }}
      onBlur={(event) => {
        // Close once focus moves elsewhere. `null` is left alone: Safari reports it for a tap on a
        // menu link, which would hide the link before the tap lands.
        const next = event.relatedTarget;
        if (next && !event.currentTarget.contains(next)) setIsOpen(false);
      }}
    >
      {/* Before the menu in the source, so that the menu lies over it. */}
      {isOpen && (
        // A pointer shortcut; Escape does the same from the keyboard.
        <div className="menu-scrim md:hidden" aria-hidden="true" onClick={() => setIsOpen(false)} />
      )}
      {/* One row of fixed height: the phone menu is laid over the page, so nothing moves. */}
      <div className="wrap flex h-16 items-center gap-2 md:gap-5">
        <a className="header-link mr-auto font-semibold whitespace-nowrap" href={home || '#hero'}>
          Paris Tataridis
        </a>
        <LanguageSwitch slug={slug} />
        <button
          ref={buttonRef}
          type="button"
          className="btn h-11 min-h-11 w-11 justify-center px-0 md:hidden"
          aria-label={isOpen ? t.closeMenu : t.openMenu}
          aria-expanded={isOpen}
          aria-controls="site-nav"
          onClick={() => setIsOpen((open) => !open)}
        >
          <svg
            viewBox="0 0 20 20"
            width="20"
            height="20"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            aria-hidden="true"
          >
            <path d={isOpen ? 'M4 4l12 12M16 4L4 16' : 'M2 5h16M2 10h16M2 15h16'} />
          </svg>
        </button>
        {/* Closed on phones it is display:none, so its links cannot be tabbed to. */}
        <nav
          id="site-nav"
          aria-label={t.nav}
          className={`${isOpen ? 'flex' : 'hidden'} menu-panel flex-col md:flex md:flex-row md:gap-[clamp(14px,2.4vw,30px)]`}
        >
          {SECTIONS.map((id) => (
            <a key={id} className="header-link" href={`${home}#${id}`}>
              {t.links[id]}
            </a>
          ))}
          <ThemeToggle className="mt-2 md:mt-0 md:self-center" />
          {motion && (
            <button
              type="button"
              className="menu-motion btn mt-2 h-11 min-h-11 shrink-0 gap-2.5 px-3.5 md:hidden"
              onClick={motion.toggle}
            >
              <svg
                viewBox="0 0 16 16"
                width="20"
                height="20"
                fill="currentColor"
                aria-hidden="true"
              >
                <path d={motion.running ? 'M4 3h3v10H4zM9 3h3v10H9z' : 'M5 3l8 5-8 5z'} />
              </svg>
              {motion.running ? strings.hero.pause : strings.hero.play}
            </button>
          )}
        </nav>
      </div>
    </header>
  );
};

export default Header;
