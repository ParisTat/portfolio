import React, { useEffect, useState } from 'react';
import { useStrings } from '../utils/language';
import { glideTo } from '../utils/smoothScroll';
import ArrowUpIcon from './icons/ArrowUpIcon';

const BackToTop: React.FC = () => {
  const [isVisible, setIsVisible] = useState(false);
  // On a phone it covers text and fields, so there it shows only on the way up.
  const [isRising, setIsRising] = useState(true);
  const { backToTop } = useStrings();

  useEffect(() => {
    // Only after a whole screen: by then the hero's pause button has scrolled out of the corner.
    let last = window.scrollY;
    const updateVisibility = () => {
      const now = window.scrollY;
      setIsVisible(now > window.innerHeight);
      if (now !== last) setIsRising(now < last);
      last = now;
    };
    updateVisibility();
    window.addEventListener('scroll', updateVisibility, { passive: true });
    return () => window.removeEventListener('scroll', updateVisibility);
  }, []);

  // The hero is the top of the page; focus goes with the scroll, as the button is about to hide.
  const handleClick = () => {
    const hero = document.getElementById('hero');
    if (hero) glideTo(hero);
  };

  const visibilityClasses = isVisible
    ? `opacity-100 translate-y-0 ${
        isRising
          ? ''
          : 'max-md:opacity-0 max-md:pointer-events-none max-md:focus-visible:opacity-100'
      }`
    : 'opacity-0 translate-y-4 invisible pointer-events-none';

  // While hidden it stays mounted (for the fade) but is removed from the tab order and a11y tree.
  return (
    <button
      type="button"
      onClick={handleClick}
      aria-label={backToTop}
      aria-hidden={!isVisible}
      tabIndex={isVisible ? 0 : -1}
      className={`btn fixed right-4 bottom-4 z-30 h-12 w-12 justify-center bg-void/90 px-0 transition-[opacity,translate,visibility] duration-300 motion-reduce:transition-none md:right-8 md:bottom-8 ${visibilityClasses}`}
    >
      <ArrowUpIcon aria-hidden="true" />
    </button>
  );
};

export default BackToTop;
