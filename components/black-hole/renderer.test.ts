import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createHeroScene } from './renderer';
import { SUN_FRAGMENT_SHADER } from './sunShader';

const fakeGl = (overrides: Record<string, unknown> = {}) => {
  const calls: Record<string, ReturnType<typeof vi.fn>> = {};
  const gl = new Proxy(
    {},
    {
      get: (_target, name: string) => {
        if (name in overrides) return overrides[name];
        if (name === name.toUpperCase()) return 1;
        calls[name] ??= vi.fn(() => (name.startsWith('get') ? 'ok' : {}));
        return calls[name];
      },
    },
  );
  return { gl, calls };
};

const setup = (gl: unknown) => {
  const container = document.createElement('section');
  const canvas = document.createElement('canvas');
  const orbs = [document.createElement('span'), document.createElement('span')];
  canvas.getContext = vi.fn(() => gl) as unknown as HTMLCanvasElement['getContext'];
  Object.defineProperty(container, 'clientWidth', { value: 1000 });
  Object.defineProperty(container, 'clientHeight', { value: 600 });
  return { container, canvas, orbs };
};

let frames: FrameRequestCallback[] = [];
let intersect: (isIntersecting: boolean) => void = () => {};
const disconnect = vi.fn();

beforeEach(() => {
  frames = [];
  disconnect.mockClear();
  vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => frames.push(callback));
  vi.stubGlobal('cancelAnimationFrame', vi.fn());
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      constructor(callback: IntersectionObserverCallback) {
        intersect = (isIntersecting) =>
          callback([{ isIntersecting } as IntersectionObserverEntry], this as never);
      }
      observe() {}
      disconnect = disconnect;
    },
  );
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const runFrame = (now: number) => frames.shift()?.(now);

describe('createHeroScene: the black hole', () => {
  it('keeps the still picture and places the labels when WebGL is unavailable', () => {
    const elements = setup(null);

    createHeroScene(elements);

    expect(elements.container).not.toHaveClass('gl');
    expect(elements.orbs[0].style.transform).toMatch(/^translate\(/);
  });

  it.each([
    ['a shader does not compile', { getShaderParameter: () => false }],
    ['the program does not link', { getProgramParameter: () => false }],
  ])('falls back to the still picture when %s', (_case, overrides) => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    const elements = setup(fakeGl(overrides).gl);

    createHeroScene(elements);

    expect(elements.container).not.toHaveClass('gl');
    expect(console.warn).toHaveBeenCalled();
  });

  it('draws one frame at once, at no more than 1.5 device pixels per pixel', () => {
    vi.stubGlobal('devicePixelRatio', 3);
    const { gl, calls } = fakeGl();
    const elements = setup(gl);

    createHeroScene(elements);

    expect(elements.container).toHaveClass('gl');
    expect(calls.drawArrays).toHaveBeenCalledTimes(1);
    expect(elements.canvas.width).toBe(1500);
    expect(elements.canvas.height).toBe(900);
  });

  it('draws a single still frame when not running', () => {
    const hero = createHeroScene(setup(fakeGl().gl));

    hero.setRunning(false);
    runFrame(16);

    expect(frames).toHaveLength(0);
  });

  it('keeps animating while running and stops while off screen', () => {
    const hero = createHeroScene(setup(fakeGl().gl));
    hero.setRunning(true);
    runFrame(16);
    expect(frames).toHaveLength(1);

    intersect(false);
    runFrame(32);
    expect(frames).toHaveLength(0);

    intersect(true);
    expect(frames).toHaveLength(1);
  });

  it('leans towards the mouse but ignores touch', () => {
    const elements = setup(fakeGl().gl);
    elements.container.getBoundingClientRect = () =>
      ({ left: 0, top: 0, width: 1000, height: 600 }) as DOMRect;
    const hero = createHeroScene(elements);
    const move = (pointerType: string) => {
      const event = new Event('pointermove');
      Object.assign(event, { pointerType, clientX: 1000, clientY: 0 });
      elements.container.dispatchEvent(event);
    };
    hero.setRunning(true);
    runFrame(0);
    const still = elements.orbs[0].style.transform;

    move('touch');
    runFrame(0);
    expect(elements.orbs[0].style.transform).toBe(still);

    move('mouse');
    runFrame(0);
    expect(elements.orbs[0].style.transform).not.toBe(still);
  });

  it('shows the still picture when the WebGL context is lost', () => {
    const elements = setup(fakeGl().gl);
    createHeroScene(elements);

    elements.canvas.dispatchEvent(new Event('webglcontextlost'));

    expect(elements.container).not.toHaveClass('gl');
  });

  it('releases the program, observers and animation frame on destroy', () => {
    const { gl, calls } = fakeGl();
    const elements = setup(gl);
    const hero = createHeroScene(elements);
    hero.setRunning(true);

    hero.destroy();

    expect(cancelAnimationFrame).toHaveBeenCalled();
    expect(disconnect).toHaveBeenCalled();
    expect(calls.deleteProgram).toHaveBeenCalled();
    expect(calls.deleteBuffer).toHaveBeenCalled();
    expect(calls.deleteShader).toHaveBeenCalledTimes(2);
    expect(elements.container).not.toHaveClass('gl');
  });
});

describe('createHeroScene', () => {
  /** A fake context that remembers which fragment shader each draw call used. */
  const sceneGl = (broken: string[] = []) => {
    const drawn: string[] = [];
    let used = '';
    /** A draw into a framebuffer is the warm-up, which nobody sees. */
    let unseen: unknown = null;
    const fake = fakeGl({
      bindFramebuffer: (_target: number, framebuffer: unknown) => (unseen = framebuffer),
      createShader: () => ({ source: '' }),
      shaderSource: (shader: { source: string }, source: string) => (shader.source = source),
      getShaderParameter: (shader: { source: string }) => !broken.includes(shader.source),
      createProgram: () => ({ source: '' }),
      attachShader: (program: { source: string }, shader: { source: string }) =>
        (program.source = shader.source),
      useProgram: (program: { source: string }) =>
        (used = program.source === SUN_FRAGMENT_SHADER ? 'sun' : 'blackHole'),
      drawArrays: () => unseen ?? drawn.push(used),
    });
    /** The programs used since the last call. */
    const take = () => drawn.splice(0);
    return { ...fake, take };
  };

  const start = (options?: Parameters<typeof createHeroScene>[1], broken?: string[]) => {
    const fake = sceneGl(broken);
    const elements = setup(fake.gl);
    const hero = createHeroScene(elements, options);
    return { ...fake, elements, hero };
  };

  /** Starts the loop and returns once the first frame is drawn. */
  const run = ({ hero, take }: ReturnType<typeof start>) => {
    hero.setRunning(true);
    runFrame(0);
    take();
  };

  it('draws the black hole unless told otherwise', () => {
    const { take } = start();

    expect(take()).toEqual(['blackHole']);
  });

  it('starts as the sun over the page colour it is given', () => {
    const { take, calls, elements } = start({ scene: 'sun', paper: '#ff8000' });

    expect(take()).toEqual(['sun']);
    expect(elements.container).toHaveClass('gl');
    expect(calls.uniform3f).toHaveBeenCalledWith(expect.anything(), 1, 128 / 255, 0);
  });

  it('uses warm paper when the page colour is not a six digit hex colour', () => {
    const { calls } = start({ scene: 'sun', paper: 'papayawhip' });

    expect(calls.uniform3f).toHaveBeenCalledWith(
      expect.anything(),
      0xf7 / 255,
      0xf3 / 255,
      0xea / 255,
    );
  });

  it('collapses the sun into the black hole over 900 ms', () => {
    const scene = start({ scene: 'sun' });
    run(scene);

    scene.hero.setScene('blackHole');
    runFrame(1000);
    expect(scene.take()).toEqual(['blackHole', 'sun']);
    runFrame(1700);
    expect(scene.take()).toEqual(['blackHole', 'sun']);
    expect(scene.calls.blendFunc).toHaveBeenCalled();
    runFrame(1900);
    expect(scene.take()).toEqual(['blackHole']);
  });

  it.each([
    ['blackHole', 4],
    ['sun', 2],
  ] as const)('draws the %s %i times in four frames at 60 Hz', (name, expected) => {
    const { hero, take } = start({ scene: name });
    hero.setRunning(true);
    take();

    [100, 116, 133, 150].forEach(runFrame);

    expect(take()).toHaveLength(expected);
  });

  it.each([
    ['the motion is paused', (s: ReturnType<typeof start>) => s.hero.setRunning(false), {}],
    ['the hero is off screen', () => intersect(false), {}],
    ['the caller asks for no animation', () => {}, { animate: false }],
  ])('switches at once when %s', (_case, arrange, options) => {
    const scene = start();
    run(scene);
    arrange(scene);
    scene.take();

    scene.hero.setScene('sun', options);
    frames.splice(0).forEach((callback) => callback(16));

    expect(new Set(scene.take())).toEqual(new Set(['sun']));
  });

  it('jumps to the end of a transition that gets paused', () => {
    const scene = start();
    run(scene);
    scene.hero.setScene('sun');
    runFrame(100);
    runFrame(500);
    scene.take();

    scene.hero.setRunning(false);
    frames.splice(0).forEach((callback) => callback(520));

    expect(scene.take()).toEqual(['sun']);
  });

  it('compiles each program once, and only when it is first needed', () => {
    const { hero, calls } = start();
    expect(calls.linkProgram).toHaveBeenCalledTimes(1);

    hero.setScene('sun');
    hero.setScene('blackHole');
    hero.setScene('sun');

    expect(calls.linkProgram).toHaveBeenCalledTimes(2);
  });

  it('shows the still picture for a sun that does not compile, and recovers', () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    const { hero, elements, take } = start({}, [SUN_FRAGMENT_SHADER]);
    take();

    hero.setScene('sun');
    expect(elements.container).not.toHaveClass('gl');

    hero.setScene('blackHole');
    frames.splice(0).forEach((callback) => callback(16));
    expect(elements.container).toHaveClass('gl');
    expect(take()).toEqual(['blackHole']);
  });

  it('reports the front spreading from the star until it covers the hero', () => {
    const onFront = vi.fn();
    const scene = start({ scene: 'sun', onFront });
    run(scene);

    scene.hero.setScene('blackHole');
    [1000, 1400, 1700, 1900].forEach(runFrame);

    const fronts = onFront.mock.calls.map(([front]) => front);
    expect(fronts.map((front) => front.progress)).toEqual([0, 4 / 9, 7 / 9, 1]);
    expect(fronts[0]).toMatchObject({ scene: 'blackHole', x: 730, y: 282, radius: 0 });
    expect(fronts[1].radius).toBeGreaterThan(0);
    expect(fronts[2].radius).toBeGreaterThan(fronts[1].radius);
    // The farthest corner is the bottom left one.
    expect(fronts[3].radius).toBeGreaterThanOrEqual(Math.hypot(730, 318));
  });

  it('reports a finished front when it switches at once', () => {
    const onFront = vi.fn();
    const { hero } = start({ onFront });

    hero.setScene('sun');

    expect(onFront).toHaveBeenCalledTimes(1);
    expect(onFront.mock.calls[0][0]).toMatchObject({ scene: 'sun', progress: 1 });
  });

  it('halves the resolution on a slow device, then stops on a still frame', () => {
    const onStill = vi.fn();
    const scene = start({ onStill });
    scene.hero.setRunning(true);
    let now = 0;
    const slowFrames = (count: number) => {
      for (let i = 0; i < count; i++) runFrame((now += 100));
    };

    slowFrames(21);
    expect(scene.elements.canvas.width).toBe(500);
    expect(onStill).not.toHaveBeenCalled();

    slowFrames(25);
    expect(onStill).toHaveBeenCalledExactlyOnceWith(true);
    expect(frames).toHaveLength(0);
  });

  it('keeps the other scene moving when one is too slow', () => {
    const onStill = vi.fn();
    const onFront = vi.fn();
    const scene = start({ scene: 'sun', onStill, onFront });
    scene.hero.setRunning(true);
    let now = 0;
    for (let i = 0; i < 46; i++) runFrame((now += 100));
    expect(onStill).toHaveBeenLastCalledWith(true);

    // No ring: it would draw the sun.
    scene.hero.setScene('blackHole');
    expect(onFront).toHaveBeenLastCalledWith(expect.objectContaining({ progress: 1 }));
    expect(onStill).toHaveBeenLastCalledWith(false);
    scene.take();
    runFrame((now += 16));
    runFrame((now += 16));
    expect(scene.take()).toEqual(['blackHole', 'blackHole']);
    expect(frames).toHaveLength(1);

    scene.hero.setScene('sun');
    expect(onStill).toHaveBeenLastCalledWith(true);
    frames.splice(0).forEach((callback) => callback((now += 16)));
    expect(frames).toHaveLength(0);
  });

  describe('frame budget', () => {
    /** Frames of the running loop, `ms` apart. */
    const clock = () => {
      let now = 0;
      return (count: number, ms: number) => {
        for (let i = 0; i < count; i++) runFrame((now += ms));
      };
    };

    it('judges each scene by itself, with its own resolution', () => {
      const scene = start();
      const play = clock();
      scene.hero.setRunning(true);
      play(30, 16);

      scene.hero.setScene('sun', { animate: false });
      play(30, 100);
      expect(scene.elements.canvas.width).toBe(500);

      scene.hero.setScene('blackHole', { animate: false });
      play(1, 100);
      expect(scene.elements.canvas.width).toBe(1000);
    });

    it('does not count the gap in which a scene was compiled', () => {
      const scene = start();
      const play = clock();
      scene.hero.setRunning(true);
      play(1, 40);

      scene.hero.setScene('sun', { animate: false });
      play(1, 990);
      play(25, 40);

      expect(scene.elements.canvas.width).toBe(1000);
    });

    it('does not count the frames of the ring, which draw both scenes', () => {
      const scene = start();
      const play = clock();
      scene.hero.setRunning(true);
      play(1, 100);

      scene.hero.setScene('sun');
      play(22, 100);

      expect(scene.elements.canvas.width).toBe(1000);
    });
  });

  it('releases both programs on destroy', () => {
    const { hero, calls } = start();
    hero.setScene('sun');

    hero.destroy();

    expect(calls.deleteProgram).toHaveBeenCalledTimes(2);
    expect(calls.deleteShader).toHaveBeenCalledTimes(4);
    expect(calls.deleteBuffer).toHaveBeenCalledTimes(1);
  });

  it('keeps the still picture when the scene changes after the context is lost', () => {
    const { hero, elements, take } = start();
    elements.canvas.dispatchEvent(new Event('webglcontextlost'));
    take();

    hero.setScene('sun');
    frames.splice(0).forEach((callback) => callback(16));

    expect(take()).toEqual([]);
    expect(elements.container).not.toHaveClass('gl');
  });
});

describe('a switch that leaves the screen', () => {
  it('reports its end, as no further frame would', () => {
    const onFront = vi.fn();
    const hero = createHeroScene(setup(fakeGl().gl), { onFront });
    hero.setRunning(true);
    hero.setScene('sun');

    intersect(false);

    expect(onFront).toHaveBeenLastCalledWith(expect.objectContaining({ progress: 1 }));
  });
});

describe('keeping clear of the text', () => {
  const box = (left: number, top: number, width: number, height: number) => () =>
    ({ left, top, width, height, right: left + width, bottom: top + height }) as DOMRect;

  const place = (width: number, height: number, textBox: ReturnType<typeof box>) => {
    const container = document.createElement('section');
    Object.defineProperty(container, 'clientWidth', { value: width });
    Object.defineProperty(container, 'clientHeight', { value: height });
    container.getBoundingClientRect = box(0, 0, width, height);
    const text = document.createElement('div');
    text.getBoundingClientRect = textBox;
    const orbs = [0, 1, 2].map(() => {
      const orb = document.createElement('span');
      Object.defineProperty(orb, 'offsetWidth', { value: 85 });
      return orb;
    });
    const canvas = document.createElement('canvas');
    canvas.getContext = vi.fn(() => null) as unknown as HTMLCanvasElement['getContext'];
    const hero = createHeroScene({ container, canvas, orbs, text });
    hero.setRunning(true);
    const at = (element: HTMLElement) =>
      (element.style.transform.match(/-?[\d.]+/g) ?? []).map(Number);
    const star = () => container.style.getPropertyValue('--hole-at').split(' ').map(parseFloat);
    // Forty seconds of 50 ms steps: more than one full turn.
    const orbit = () => {
      const seen: number[][] = [];
      for (let i = 1; i <= 800; i++) {
        runFrame(i * 50);
        seen.push(...orbs.map(at));
      }
      return seen;
    };
    return { orbit, star };
  };

  it('keeps the labels to the right of a text column', () => {
    const { orbit, star } = place(1024, 700, box(41, 150, 510, 400));

    for (const [x] of orbit()) {
      expect(x).toBeGreaterThanOrEqual(551);
      expect(x + 85).toBeLessThanOrEqual(1024);
    }
    expect(star()[0]).toBeGreaterThan(551);
  });

  it('keeps the labels and the star above a text below them', () => {
    const { orbit, star } = place(768, 700, box(31, 260, 700, 400));

    for (const [, y] of orbit()) {
      expect(y).toBeGreaterThanOrEqual(0);
      expect(y + 22).toBeLessThanOrEqual(260);
    }
    expect(star()[1]).toBeLessThan(200);
  });

  it('draws the star smaller and higher on a short phone', () => {
    const tall = place(390, 800, box(16, 420, 358, 340)).star();
    const short = place(320, 576, box(16, 140, 288, 396)).star();

    expect(tall[1]).toBeCloseTo(216, 0);
    expect(short[1]).toBeLessThan(90);
  });
});

describe('the sun', () => {
  it('starts later in its own time than the black hole, during an eruption', () => {
    const clocks = (scene: 'sun' | 'blackHole') => {
      const { gl, calls } = fakeGl({ getUniformLocation: (_p: unknown, name: string) => name });
      createHeroScene(setup(gl), { scene });
      return calls.uniform1f.mock.calls.find(([name]) => name === 'T')?.[1] as number;
    };

    expect(clocks('sun') - clocks('blackHole')).toBe(17);
  });
});

describe('preparing the other scene', () => {
  const DONE = 0x91b1;
  const LINK = 'link';
  /** A driver that compiles in the background and says when it is done. */
  const slowGl = ({ parallel = true, linked = (): boolean => true } = {}) => {
    const state = { done: false, lost: false, asked: [] as string[] };
    const program = () => ({ first: false });
    let made = 0;
    const fake = fakeGl({
      LINK_STATUS: LINK,
      getExtension: () => (parallel ? { COMPLETION_STATUS_KHR: DONE } : null),
      isContextLost: () => state.lost,
      createProgram: () => ({ ...program(), first: made++ === 0 }),
      getProgramParameter: (p: { first: boolean }, key: number | string) => {
        if (key === DONE) return state.done;
        if (!p.first) state.asked.push('status');
        return p.first || linked();
      },
      getUniformLocation: (p: { first: boolean }) => {
        if (!p.first) state.asked.push('uniform');
        return {};
      },
    });
    return { ...fake, state };
  };

  const start = (options?: Parameters<typeof slowGl>[0]) => {
    const fake = slowGl(options);
    const elements = setup(fake.gl);
    const onFront = vi.fn();
    const hero = createHeroScene(elements, { onFront });
    hero.setRunning(true);
    runFrame(0);
    /** Every callback waiting for the next frame. */
    const tick = (now: number) => frames.splice(0).forEach((callback) => callback(now));
    const progress = () => onFront.mock.calls.map(([front]) => front.progress);
    return { ...fake, elements, hero, tick, progress };
  };

  let clock = 0;
  beforeEach(() => {
    // Cancelling works here, as more than one loop can be waiting for the same frame.
    let ids = 0;
    const cancelled = new Set<number>();
    vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
      const id = ++ids;
      frames.push((now) => {
        if (!cancelled.has(id)) callback(now);
      });
      return id;
    });
    vi.stubGlobal('cancelAnimationFrame', (id: number) => cancelled.add(id));
    clock = 0;
    vi.spyOn(performance, 'now').mockImplementation(() => clock);
  });

  it('asks nothing of a program until the driver is done, then warms it up unseen', () => {
    const { hero, calls, state, tick } = start();
    const drawn = () => calls.drawArrays.mock.calls.length;

    hero.warm();
    tick(16);
    tick(32);
    expect(calls.linkProgram).toHaveBeenCalledTimes(2);
    expect(state.asked).toEqual([]);

    state.done = true;
    tick(48);
    expect(state.asked).toContain('uniform');
    expect(calls.bindFramebuffer).toHaveBeenLastCalledWith(expect.anything(), null);
    const after = drawn();
    hero.warm();
    expect(calls.linkProgram).toHaveBeenCalledTimes(2);
    expect(drawn()).toBe(after);
  });

  it('plays the ring at once when the scene is ready', () => {
    const { hero, state, tick, progress } = start();
    hero.warm();
    state.done = true;
    tick(16);

    hero.setScene('sun');
    tick(100);

    expect(progress()).toEqual([0]);
  });

  it('keeps the old scene until the new one is ready, then plays the ring', () => {
    const { hero, calls, state, tick, progress, elements } = start();

    hero.setScene('sun');
    tick(16);
    expect(progress()).toEqual([]);
    expect(elements.container).toHaveClass('gl');
    expect(state.asked).toEqual([]);

    state.done = true;
    tick(32);
    tick(48);
    expect(progress()[0]).toBe(0);
    expect(calls.linkProgram).toHaveBeenCalledTimes(2);
  });

  it('gives up the ring after a while and shows the scene when it arrives', () => {
    const { hero, state, tick, progress, elements } = start();

    hero.setScene('sun');
    clock = 2000;
    tick(2000);
    expect(progress()).toEqual([1]);
    expect(elements.container).not.toHaveClass('gl');

    state.done = true;
    tick(2016);
    expect(elements.container).toHaveClass('gl');
    expect(progress()).toEqual([1]);
  });

  it('switches to the still picture at once when no ring is wanted', () => {
    const { hero, state, tick, progress, elements } = start();

    hero.setScene('sun', { animate: false });
    expect(progress()).toEqual([1]);
    expect(elements.container).not.toHaveClass('gl');

    state.done = true;
    tick(16);
    expect(elements.container).toHaveClass('gl');
  });

  it('can go back to the old scene while it waits', () => {
    const { hero, state, tick, progress } = start();

    hero.setScene('sun');
    hero.setScene('blackHole');
    state.done = true;
    tick(16);

    expect(progress()).toEqual([1]);
  });

  it('ends the switch on the still picture when the program fails', () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    const { hero, state, tick, progress, elements } = start({ linked: () => false });

    hero.setScene('sun');
    state.done = true;
    tick(16);

    expect(progress()).toEqual([1]);
    expect(elements.container).not.toHaveClass('gl');
    expect(console.warn).toHaveBeenCalled();
  });

  it.each([
    [
      'the context is lost',
      (s: ReturnType<typeof start>) => {
        s.state.lost = true;
        s.elements.canvas.dispatchEvent(new Event('webglcontextlost'));
      },
    ],
    ['the hero leaves the screen', () => intersect(false)],
    ['the motion is paused', (s: ReturnType<typeof start>) => s.hero.setRunning(false)],
  ])('ends the switch when %s while it waits', (_case, happen) => {
    const scene = start();

    scene.hero.setScene('sun');
    happen(scene);

    expect(scene.progress()).toEqual([1]);
    expect(scene.elements.container).not.toHaveClass('gl');
  });

  it('waits a moment without asking where the driver cannot report', () => {
    const { hero, state, tick } = start({ parallel: false });

    hero.warm();
    clock = 900;
    tick(900);
    expect(state.asked).toEqual([]);

    clock = 3000;
    tick(3000);
    expect(state.asked).toContain('uniform');
  });

  it('still gets the ring for a press where the driver cannot report', () => {
    const { hero, tick, progress } = start({ parallel: false });

    hero.setScene('sun');
    for (clock = 100; clock <= 1400; clock += 100) tick(clock);

    expect(progress()[0]).toBe(0);
  });

  it('keeps asking after the wanted sun while the other one is warmed again', () => {
    const { hero, state, tick, elements } = start();
    hero.setScene('sun', { animate: false });

    hero.warm();
    state.done = true;
    tick(16);

    expect(elements.container).toHaveClass('gl');
  });

  it('asks once per frame however often the switch is reached for', () => {
    const { hero, calls, tick } = start();
    hero.setRunning(false);
    tick(16);

    // Pointer in and out, again and again, while it compiles.
    for (let i = 0; i < 4; i++) hero.warm();
    tick(32);

    expect(frames).toHaveLength(1);
    expect(calls.linkProgram).toHaveBeenCalledTimes(2);
  });

  it('does not judge a sun by the frames in which it was not there to draw', () => {
    const { hero, state, tick, elements } = start();
    hero.setScene('sun', { animate: false });
    let now = 0;
    for (let i = 0; i < 30; i++) tick((now += 16));

    state.done = true;
    for (let i = 0; i < 25; i++) tick((now += 100));

    expect(elements.canvas.width).toBe(500);
  });

  it('stops asking once destroyed, and frees the unfinished program', () => {
    const { hero, calls, tick } = start();
    hero.warm();

    hero.destroy();
    tick(16);

    expect(frames).toHaveLength(0);
    expect(calls.deleteProgram).toHaveBeenCalledTimes(2);
  });
});
