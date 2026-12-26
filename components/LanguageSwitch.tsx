import React, { useSyncExternalStore } from 'react';
import { homePath, useLang, type Lang } from '../utils/language';
import { sectionInView } from '../utils/sectionInView';

// Each option is named in its own language, so these are not translated.
const OPTIONS: ReadonlyArray<{ lang: Lang; short: string; name: string }> = [
  { lang: 'en', short: 'EN', name: 'English' },
  { lang: 'el', short: 'ΕΛ', name: 'Ελληνικά' },
];

const subscribe = (onChange: () => void) => {
  window.addEventListener('hashchange', onChange);
  window.addEventListener('popstate', onChange);
  return () => {
    window.removeEventListener('hashchange', onChange);
    window.removeEventListener('popstate', onChange);
  };
};

interface LanguageSwitchProps {
  /** The case study on screen; none on the home page. */
  slug?: string;
}

/**
 * Links to this page in each language. A plain click on the other language goes to the section in
 * view; the rendered address (the section in the URL) serves everything else, e.g. a new tab.
 */
const LanguageSwitch: React.FC<LanguageSwitchProps> = ({ slug }) => {
  const current = useLang();
  const hash = useSyncExternalStore(subscribe, () => window.location.hash);
  const page = slug ? `projects/${slug}/` : '';
  const address = (lang: Lang, anchor: string) => `${homePath(lang)}${page}${anchor}`;

  // Read at the moment of the click: scrolling does not change the URL.
  const keepPlace = (event: React.MouseEvent<HTMLAnchorElement>, lang: Lang) => {
    const { button, ctrlKey, metaKey, shiftKey, altKey, currentTarget } = event;
    if (lang === current || button !== 0 || ctrlKey || metaKey || shiftKey || altKey) return;
    const id = sectionInView();
    currentTarget.setAttribute('href', address(lang, id && `#${id}`));
  };

  return (
    <div className="lang-switch">
      {OPTIONS.map(({ lang, short, name }) => (
        <a
          key={lang}
          href={address(lang, hash)}
          onClick={(event) => keepPlace(event, lang)}
          lang={lang}
          hrefLang={lang}
          aria-label={name}
          aria-current={lang === current ? 'page' : undefined}
        >
          {short}
        </a>
      ))}
    </div>
  );
};

export default LanguageSwitch;
