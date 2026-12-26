import React from 'react';
import { useStrings } from '../utils/language';
import GitHubIcon from './icons/GitHubIcon';
import LinkedInIcon from './icons/LinkedInIcon';

const PROFILES = [
  { name: 'GitHub', href: 'https://github.com/ParisTat', Icon: GitHubIcon },
  {
    name: 'LinkedIn',
    href: 'https://www.linkedin.com/in/paris-rafail-tataridis-494767231/',
    Icon: LinkedInIcon,
  },
];

const Footer: React.FC = () => {
  const t = useStrings().footer;

  return (
    // The bottom padding keeps the back-to-top button off the footer's text and links.
    <footer className="border-t border-line pt-[26px] pb-20 text-[15px] text-dim md:pb-24">
      <div className="wrap flex flex-wrap items-center justify-between gap-4">
        <p>
          &copy; {new Date().getFullYear()} Tataridis Paris-Rafail. {t.rights}
        </p>
        <div className="flex gap-2">
          {PROFILES.map(({ name, href, Icon }) => (
            <a
              key={name}
              href={href}
              aria-label={t.profile(name)}
              className="header-link min-w-11 justify-center"
              target="_blank"
              rel="noopener noreferrer"
            >
              <Icon className="h-6 w-6" aria-hidden="true" />
            </a>
          ))}
        </div>
      </div>
    </footer>
  );
};

export default Footer;
