import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
// Vite bundles the PDF and returns its URL with the deploy base.
import cvUrl from '../assets/documents/cv.pdf?url';
import { cvConfig } from '../config/cvConfig';
import { publishHeroMotion } from '../utils/heroMotion';
import { useStrings } from '../utils/language';
import { prefersReducedMotion, REDUCED_MOTION_QUERY } from '../utils/reducedMotion';
import {
  claimThemeSwitch,
  getTheme,
  holdTheme,
  releaseTheme,
  useTheme,
  type Theme,
} from '../utils/theme';
import { createHeroScene, type HeroScene, type SceneName } from './black-hole/renderer';
import { createSweep, type Sweep } from './heroSweep';

/** The page colour of the light theme, for the paper behind the sun. */
const PAPER = '#f7f3ea';
/** The latest the idle preparation waits. */
const IDLE_TIMEOUT_MS = 2000;
const SCENES: Record<Theme, SceneName> = { dark: 'blackHole', light: 'sun' };

/** True while the hero fills at least half the screen, so that its star is there to watch. */
const onScreen = (hero: HTMLElement) =>
  hero.getBoundingClientRect().bottom > window.innerHeight / 2;

const Hero: React.FC = () => {
  const sectionRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const textRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<{ hero: HeroScene; sweep: Sweep; theme: Theme } | null>(null);
  const { hero: t, cv } = useStrings();
  const theme = useTheme();
  const [isRunning, setIsRunning] = useState(() => !prefersReducedMotion());
  const [isStill, setIsStill] = useState(false);

  // Before the first paint, so the page never shows the other theme's star.
  useLayoutEffect(() => {
    const container = sectionRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;
    const orbs = [...container.querySelectorAll<HTMLElement>('.orb')];
    const sweep = createSweep(container);
    const hero = createHeroScene(
      { container, canvas, orbs, text: textRef.current },
      {
        scene: SCENES[getTheme()],
        paper: PAPER,
        onFront: (front) => {
          sweep.follow(front);
          if (front.progress >= 1) releaseTheme();
        },
        onStill: setIsStill,
      },
    );
    sceneRef.current = { hero, sweep, theme: getTheme() };
    const release = claimThemeSwitch(
      () => container.classList.contains('gl') && onScreen(container),
    );
    return () => {
      release();
      hero.destroy();
      sceneRef.current = null;
      releaseTheme();
    };
  }, []);

  useLayoutEffect(() => {
    sceneRef.current?.hero.setRunning(isRunning);
  }, [isRunning]);

  // The other star is compiled ahead of the switch: when the page is idle, and at the latest when
  // the visitor reaches for the switch. Not when idle without motion, where there is no ring.
  useEffect(() => {
    const warm = () => sceneRef.current?.hero.warm();
    const reach = (event: Event) => {
      if ((event.target as Element).closest?.('.theme-toggle')) warm();
    };
    const events = ['pointerover', 'focusin', 'touchstart'];
    events.forEach((name) => document.addEventListener(name, reach, { passive: true }));
    let cancel = () => {};
    if (!prefersReducedMotion()) {
      if (window.requestIdleCallback) {
        const id = window.requestIdleCallback(warm, { timeout: IDLE_TIMEOUT_MS });
        cancel = () => window.cancelIdleCallback(id);
      } else {
        // Safari has no idle callback.
        const id = window.setTimeout(warm, IDLE_TIMEOUT_MS);
        cancel = () => window.clearTimeout(id);
      }
    }
    return () => {
      cancel();
      events.forEach((name) => document.removeEventListener(name, reach));
    };
  }, []);

  // The phone menu offers the same control as the button in the corner.
  useEffect(() => {
    const toggle = () => setIsRunning((on) => !on);
    publishHeroMotion(isStill ? null : { running: isRunning, toggle });
    return () => publishHeroMotion(null);
  }, [isRunning, isStill]);

  useLayoutEffect(() => {
    const current = sceneRef.current;
    const container = sectionRef.current;
    if (!current || !container || current.theme === theme) return;
    const animate = onScreen(container);
    if (animate) {
      current.sweep.start(current.theme);
      // A switch made before the ring ends waits for it (released in onFront).
      holdTheme();
    }
    current.theme = theme;
    // Without motion (paused, reduced, too slow) it reports the end at once.
    current.hero.setScene(SCENES[theme], { animate });
  }, [theme]);

  // Follow the system setting if it changes while the page is open.
  useEffect(() => {
    const query = window.matchMedia(REDUCED_MOTION_QUERY);
    const handleChange = () => setIsRunning(!query.matches);
    query.addEventListener('change', handleChange);
    return () => query.removeEventListener('change', handleChange);
  }, []);

  return (
    <section id="hero" ref={sectionRef} className="hero">
      <canvas ref={canvasRef} aria-hidden="true" />
      {t.orbs.map((label) => (
        <span key={label} className="orb" aria-hidden="true">
          {label}
        </span>
      ))}
      <div className="wrap pointer-events-none relative">
        <div
          ref={textRef}
          className="pointer-events-auto max-w-[560px] min-[821px]:max-w-[min(560px,54%)]"
        >
          <h1 className="text-[clamp(46px,6.6vw,84px)]">{t.title}</h1>
          <p className="mt-3.5 mb-5 max-w-[44ch] text-[clamp(18px,1.6vw,21px)] min-[821px]:mt-[22px] min-[821px]:mb-[30px]">
            {t.intro}
          </p>
          <div className="btns">
            <a className="btn btn-main" href="#projects">
              {t.seeWork}
            </a>
            <a className="btn" href={cvUrl} download={cvConfig.downloadName}>
              {cv}
            </a>
          </div>
        </div>
      </div>
      <button
        type="button"
        hidden={isStill}
        // Phones have it in the menu instead.
        className="hero-pause max-md:hidden"
        aria-label={isRunning ? t.pause : t.play}
        onClick={() => setIsRunning((on) => !on)}
      >
        <svg viewBox="0 0 16 16" width="16" height="16" fill="currentColor" aria-hidden="true">
          <path d={isRunning ? 'M4 3h3v10H4zM9 3h3v10H9z' : 'M5 3l8 5-8 5z'} />
        </svg>
      </button>
    </section>
  );
};

export default Hero;
