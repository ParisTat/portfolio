import React from 'react';
import { useStrings } from '../utils/language';
import { toggleTheme, useChosenTheme } from '../utils/theme';

interface ThemeToggleProps {
  className?: string;
}

/**
 * A sun in the dark and a moon in the light: the icon shows what a press brings. A labelled row in
 * the phone menu, an icon in the bar from `md` up; `aria-pressed` says whether it is on.
 */
const ThemeToggle: React.FC<ThemeToggleProps> = ({ className = '' }) => {
  const label = useStrings().header.lightTheme;
  const isLight = useChosenTheme() === 'light';

  return (
    <button
      type="button"
      className={`theme-toggle btn h-11 min-h-11 shrink-0 gap-2.5 px-3.5 md:w-11 md:justify-center md:px-0 ${className}`}
      aria-pressed={isLight}
      title={label}
      onClick={(event) => toggleTheme(event.currentTarget)}
      // A held key would otherwise flash the page at the key's repeat rate.
      onKeyDown={(event) => event.repeat && event.preventDefault()}
    >
      <svg
        viewBox="0 0 24 24"
        width="20"
        height="20"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        {isLight ? (
          <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z" />
        ) : (
          <>
            <circle cx="12" cy="12" r="4" />
            <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
          </>
        )}
      </svg>
      <span className="md:sr-only">{label}</span>
      {/* In the menu the state is drawn as a switch; `aria-pressed` already says it. */}
      <span className="switch ml-auto md:hidden" aria-hidden="true" />
    </button>
  );
};

export default ThemeToggle;
