// Draws the hero: a WebGL black hole (or, for the light theme, a sun) and the labels orbiting it.
// Without WebGL (or after the context is lost) the canvas is hidden and the CSS still picture behind
// it shows; the labels keep working either way.
import { createFrameBudget } from './budget';
import { createStage, UNREPORTED_WAIT_MS, type SceneName, type Uniforms } from './gl';

export type { SceneName };

const MAX_PIXEL_RATIO = 1.5;
/** Phones and narrow tablets: the black hole sits above the text instead of beside it. */
const NARROW_PX = 820;
/** Half a label's height, and the space kept between it and anything else. */
const LABEL_HALF = 11;
const GAP = 8;
/** The corner the pause button sits in. */
const PAUSE_ROOM = 80;
/** Sine of the steepest tilt of the orbit, with the pointer at one side. */
const MAX_TILT = Math.sin(0.27);
const POINTER_EASING = 0.05;
const MAX_STEP_S = 0.05;
const TRANSITION_MS = 900;
/** Where the sun's clock starts: an eruption on its way up, also the still picture. */
const SUN_START_S = 17;
/** The slow sun costs about twice the black hole per frame, so it is drawn at half the rate. */
const SUN_FRAME_MS = 30;
/**
 * How long a press waits for a scene that is still compiling before it goes without the ring. Longer
 * than the wait for a driver that cannot report, so that such a driver can still get one.
 */
const RING_WAIT_MS = UNREPORTED_WAIT_MS + 500;
/** Resolution factor for devices that cannot keep up at the normal one. */
const LOW_RESOLUTION = 0.5;
/** Warm paper white, used when no valid page colour is given. */
const DEFAULT_PAPER = '#f7f3ea';

export interface HeroScene {
  setRunning: (running: boolean) => void;
  destroy: () => void;
  /** Switches scenes. Animates only while running and on screen, and unless animate is false. */
  setScene: (scene: SceneName, options?: { animate?: boolean }) => void;
  /** Compiles the other scene ahead of a switch, without holding the page up. */
  warm: () => void;
}

/**
 * The edge of the new scene as it spreads from the star in a transition. Inside the circle
 * (CSS pixels, relative to the container) the page already looks like `scene`.
 */
export interface Front {
  scene: SceneName;
  /** 0 to 1; 1 is reported once, when the switch is complete. */
  progress: number;
  x: number;
  y: number;
  radius: number;
}

export interface HeroSceneOptions {
  scene?: SceneName;
  /** The light page colour behind the sun, as #rrggbb. */
  paper?: string;
  /** Called on every frame of a transition, and once for a switch without one. */
  onFront?: (front: Front) => void;
  /**
   * Called when the shown scene turns out too slow to animate and stays a still picture (true),
   * and when a later switch leaves or returns to such a scene.
   */
  onStill?: (isStill: boolean) => void;
}

interface HeroElements {
  container: HTMLElement;
  canvas: HTMLCanvasElement;
  orbs: HTMLElement[];
  /** The hero's text column, which the star and the labels keep clear of. */
  text?: HTMLElement | null;
}

function toRgb(hex: string): number[] {
  const value = /^#[0-9a-f]{6}$/i.test(hex) ? hex : DEFAULT_PAPER;
  return [1, 3, 5].map((at) => parseInt(value.slice(at, at + 2), 16) / 255);
}

const smoothstep = (from: number, to: number, value: number) => {
  const t = Math.min(1, Math.max(0, (value - from) / (to - from)));
  return t * t * (3 - 2 * t);
};

/** How far the sun has collapsed into the black hole: 0 is the sun, 1 the black hole. */
const collapseOf = (scene: SceneName) => (scene === 'blackHole' ? 1 : 0);

export function createHeroScene(
  { container, canvas, orbs, text }: HeroElements,
  {
    scene: initialScene = 'blackHole',
    paper = DEFAULT_PAPER,
    onFront,
    onStill,
  }: HeroSceneOptions = {},
): HeroScene {
  let stage = createStage(canvas);
  let scene = initialScene;
  let collapse = collapseOf(scene);
  let transition: { start: number | null; progress: number } | null = null;
  // The sun costs more than the black hole, so each is judged, and scaled down, by itself.
  const budgets = { blackHole: createFrameBudget(), sun: createFrameBudget() };
  let resolutions = { blackHole: 1, sun: 1 };
  /** A scene too slow to animate stays still; the other one is judged by itself. */
  let tooSlow = { blackHole: false, sun: false };
  /** True between a drawn frame and the next one, so their distance measures the drawing. */
  let measuring = false;
  const paperColour = toRgb(paper);
  container.classList.toggle('gl', stage?.prepare(scene) ?? false);

  let running = false;
  let visible = true;
  let frameId = 0;
  let lastTime = 0;
  let time = 0;
  let drawnAt = -Infinity;
  /** A switch whose scene is still compiling, still wanting its ring. */
  let waiting: { scene: SceneName; since: number } | null = null;
  /** One loop per scene, so that asking after one never ends the asking after the other. */
  const polls: Record<SceneName, number> = { blackHole: 0, sun: 0 };
  const stopPolls = () => Object.values(polls).forEach((id) => cancelAnimationFrame(id));
  let pointer = { x: 0, y: 0, targetX: 0, targetY: 0 };

  /** The text column, from the hero's corner. Null before it has a size. */
  const textBox = () => {
    if (!text) return null;
    const box = text.getBoundingClientRect();
    if (!box.width) return null;
    const origin = container.getBoundingClientRect();
    return { top: box.top - origin.top, right: box.right - origin.left };
  };

  /** Where the star is, how wide the labels circle it, and how far the front travels. */
  const layout = () => {
    const width = container.clientWidth;
    const height = container.clientHeight;
    const narrow = width <= NARROW_PX;
    let x = width * (narrow ? 0.5 : 0.73);
    let y = height * (narrow ? 0.27 : 0.47);
    let radius = narrow
      ? Math.min(width * 0.115, height * 0.075)
      : Math.min(width * 0.068, height * 0.14);
    const box = textBox();
    // Beside or above the text: shrink and move the star into what the text leaves free.
    if (box && narrow) {
      radius = Math.min(radius, box.top / 3.6);
      y = Math.min(y, box.top - 1.75 * radius);
    } else if (box) {
      const edge = box.right + GAP;
      radius = Math.min(radius, (width - edge) / 3.4);
      x = Math.min(Math.max(x, edge + 1.7 * radius), width - 1.7 * radius);
    }
    let orbitX = radius * (narrow ? 3.3 : 3.6);
    let orbitY = radius * (narrow ? 1.7 : 1.75);
    if (box) {
      const label = Math.max(0, ...orbs.map((orb) => orb.offsetWidth));
      const below = narrow ? box.top - y : height - PAUSE_ROOM - y;
      const vertical = Math.max(0, Math.min(y, below) - LABEL_HALF - GAP);
      // A label starts 5px left of its point on the orbit and runs to the right.
      const left = narrow ? x : x - box.right - GAP - 5;
      orbitX = Math.max(
        0,
        Math.min(orbitX, left, width - x - label - GAP, vertical / MAX_TILT / 2),
      );
      orbitY = Math.max(0, Math.min(orbitY, vertical - orbitX * MAX_TILT));
    }
    // The farthest corner, plus the soft edge of the front.
    const reach = Math.hypot(Math.max(x, width - x), Math.max(y, height - y)) + radius * 1.5;
    return { width, height, x, y, radius, orbitX, orbitY, reach };
  };

  const frontRadius = (reach: number, progress: number) => reach * progress ** 1.5;

  const report = (progress: number) => {
    const { x, y, reach } = layout();
    onFront?.({ scene, progress, x, y, radius: frontRadius(reach, progress) });
  };

  const draw = () => {
    const { width, height, x, y, radius, orbitX, orbitY, reach } = layout();
    // The still picture behind the canvas (index.css) follows the same spot and size.
    container.style.setProperty('--hole-at', `${Math.round(x)}px ${Math.round(y)}px`);
    container.style.setProperty('--hole-r', `${Math.floor(radius)}px`);
    const ratio = Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO) * resolutions[scene];
    const direction = transition ? (scene === 'blackHole' ? 1 : -1) : 0;

    const values: Uniforms = {
      R: [Math.round(width * ratio), Math.round(height * ratio)],
      C: [x * ratio, (height - y) * ratio],
      M: [pointer.x, pointer.y],
      T: [time + 20],
      S: [radius * ratio],
      K: [collapse],
      B: paperColour,
      F: [transition ? frontRadius(reach, transition.progress) / radius : 0, direction],
    };
    const sunValues: Uniforms = { ...values, T: [time + 20 + SUN_START_S] };
    if (transition) {
      // The sun on top, open where the black hole underneath shows through.
      stage?.draw('blackHole', values);
      stage?.draw('sun', sunValues, true);
    } else {
      stage?.draw(scene, scene === 'sun' ? sunValues : values);
    }

    const tilt = 0.2 - pointer.x * 0.07;
    orbs.forEach((orb, index) => {
      const angle = time * 0.16 + 0.6 + (index * Math.PI * 2) / orbs.length;
      const ox = Math.cos(angle) * orbitX;
      const oy = Math.sin(angle) * orbitY;
      const left = x + ox * Math.cos(tilt) + oy * Math.sin(tilt) * 0.3 - 5;
      const top = y + oy - ox * Math.sin(tilt) - 11;
      orb.style.transform = `translate(${left}px,${top}px)`;
      orb.style.opacity = String(0.72 + 0.28 * Math.sin(angle));
    });
  };

  const frame = (now: number) => {
    frameId = 0;
    const step = Math.min(MAX_STEP_S, (now - lastTime) / 1000 || 0);
    const verdict = running && measuring ? budgets[scene](now - lastTime) : null;
    measuring = false;
    lastTime = now;
    if (verdict === 'lower') resolutions = { ...resolutions, [scene]: LOW_RESOLUTION };
    if (verdict === 'stop') {
      tooSlow = { ...tooSlow, [scene]: true };
      // The opening picture was composed to be seen still.
      time = 0;
      finishTransition();
      onStill?.(true);
    }
    const animating = running && !tooSlow[scene];
    if (animating) {
      time += step;
      pointer = {
        ...pointer,
        x: pointer.x + (pointer.targetX - pointer.x) * POINTER_EASING,
        y: pointer.y + (pointer.targetY - pointer.y) * POINTER_EASING,
      };
    }
    let progress: number | null = null;
    if (transition) {
      const start = transition.start ?? now;
      progress = Math.min(1, (now - start) / TRANSITION_MS);
      const eased = smoothstep(0, 1, progress);
      collapse = scene === 'blackHole' ? eased : 1 - eased;
      transition = progress === 1 ? null : { start, progress };
    }
    const sunOnly = scene === 'sun' && !transition;
    const drew = !animating || !sunOnly || now - drawnAt >= SUN_FRAME_MS;
    if (drew) {
      drawnAt = now;
      draw();
    }
    if (progress !== null) report(progress);
    if (animating && visible) {
      // A frame of the ring draws both scenes, so it says nothing about either.
      // Nor does a frame with nothing to draw, its scene still compiling.
      measuring = drew && !transition && (stage?.isReady(scene) ?? false);
      frameId = requestAnimationFrame(frame);
    }
  };

  const requestFrame = () => {
    if (!frameId) frameId = requestAnimationFrame(frame);
  };

  const finishTransition = () => {
    const wasRunning = transition !== null;
    transition = null;
    collapse = collapseOf(scene);
    // Last, as whoever hears the end may ask for the next switch.
    if (wasRunning) report(1);
  };

  const otherOf = (name: SceneName): SceneName => (name === 'sun' ? 'blackHole' : 'sun');

  /** Shows a scene: by the ring if asked and possible, otherwise at once. */
  const show = (next: SceneName, ring: boolean) => {
    const previousReady = stage?.isReady(scene) ?? false;
    const nextReady = stage?.isReady(next) ?? false;
    const wasStill = tooSlow[scene];
    scene = next;
    // The gap to the next frame may hold a shader compile.
    measuring = false;
    // A scene that is not ready leaves the still picture behind the canvas to stand in for it.
    container.classList.toggle('gl', nextReady);
    if (tooSlow[next]) time = 0;
    if (tooSlow[next] !== wasStill) onStill?.(tooSlow[next]);
    // A switch in the middle of another one starts from where that one was heading. The ring
    // draws both scenes, so a device too slow for either gets none.
    const canRing = !tooSlow.blackHole && !tooSlow.sun;
    if (ring && running && canRing && visible && previousReady && nextReady) {
      transition = { start: null, progress: 0 };
      requestFrame();
      return;
    }
    transition = null;
    collapse = collapseOf(scene);
    report(1);
    // At once, so a theme change never leaves the old scene behind.
    draw();
    // The loop stops on a still scene, and this one may move.
    if (running && !tooSlow[next]) requestFrame();
  };

  /** Asks after the scene that is wanted or being prepared, frame by frame, until it is settled. */
  const watch = (name: SceneName) => {
    cancelAnimationFrame(polls[name]);
    polls[name] = 0;
    const state = stage?.poll(name) ?? 'failed';
    if (
      waiting?.scene === name &&
      (state !== 'pending' || performance.now() - waiting.since > RING_WAIT_MS)
    ) {
      waiting = null;
      show(name, true);
    } else if (state === 'ready' && scene === name && !container.classList.contains('gl')) {
      container.classList.add('gl');
      draw();
      requestFrame();
    }
    if (state === 'pending') polls[name] = requestAnimationFrame(() => watch(name));
  };

  /** A switch that can no longer have its ring takes effect now. */
  const stopWaiting = () => {
    if (!waiting) return;
    const next = waiting.scene;
    waiting = null;
    show(next, false);
  };

  const handlePointer = (event: PointerEvent) => {
    if (!running || event.pointerType === 'touch') return;
    const box = container.getBoundingClientRect();
    pointer = {
      ...pointer,
      targetX: ((event.clientX - box.left) / box.width) * 2 - 1,
      targetY: 1 - ((event.clientY - box.top) / box.height) * 2,
    };
  };

  const handleContextLost = () => {
    stage = null;
    stopPolls();
    stopWaiting();
    container.classList.remove('gl');
  };

  const onScreen = new IntersectionObserver((entries) => {
    visible = entries[entries.length - 1].isIntersecting;
    if (visible) requestFrame();
    // No frames are drawn off screen, and whoever follows the front must still hear the end.
    else {
      stopWaiting();
      finishTransition();
    }
  });
  const resize = new ResizeObserver(requestFrame);

  container.addEventListener('pointermove', handlePointer);
  canvas.addEventListener('webglcontextlost', handleContextLost);
  onScreen.observe(container);
  resize.observe(container);
  // Fonts arriving or a new language change the text without resizing the hero.
  if (text) resize.observe(text);
  // Drawn at once, so a page transition never captures an empty hero.
  draw();

  return {
    setRunning: (next) => {
      running = next;
      if (!running) {
        stopWaiting();
        finishTransition();
      }
      requestFrame();
    },
    setScene: (next, { animate = true } = {}) => {
      if (next === (waiting?.scene ?? scene)) return;
      waiting = null;
      if (next === scene) {
        // Back before the ring could start: nothing to draw, only to say that it is over.
        report(1);
        return;
      }
      if (stage?.poll(next) !== 'pending') {
        show(next, animate);
        return;
      }
      // Still compiling. With a ring to play, the old scene carries on until it can.
      if (animate && running && visible) waiting = { scene: next, since: performance.now() };
      else show(next, false);
      watch(next);
    },
    warm: () => {
      // A device that struggles with what it shows is not given more to do.
      if (stage && !tooSlow[scene] && !waiting) watch(otherOf(scene));
    },
    destroy: () => {
      running = false;
      cancelAnimationFrame(frameId);
      frameId = 0;
      stopPolls();
      waiting = null;
      onScreen.disconnect();
      resize.disconnect();
      container.removeEventListener('pointermove', handlePointer);
      canvas.removeEventListener('webglcontextlost', handleContextLost);
      stage?.dispose();
      container.classList.remove('gl');
    },
  };
}
