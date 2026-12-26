// The WebGL side of the hero: one canvas, one full-screen triangle and a program per scene. A
// program is compiled when its scene is first needed: at once for the scene on screen, in the
// background for the other one, as a slow compile (over a second on Direct3D) must not freeze the
// page.
import { FRAGMENT_SHADER, VERTEX_SHADER } from './shader';
import { SUN_FRAGMENT_SHADER } from './sunShader';

const SOURCES = { blackHole: FRAGMENT_SHADER, sun: SUN_FRAGMENT_SHADER };
const UNIFORMS = ['R', 'C', 'M', 'T', 'S', 'K', 'B', 'F'] as const;

/** Where the driver cannot say that it is done, the wait before it is asked for the result. */
export const UNREPORTED_WAIT_MS = 1000;

export type SceneName = keyof typeof SOURCES;
export type Uniforms = Record<(typeof UNIFORMS)[number], number[]>;

export type SceneState = 'pending' | 'ready' | 'failed';

export interface Stage {
  /** Compiles the scene if needed, waiting for it. False when it cannot be drawn. */
  prepare: (name: SceneName) => boolean;
  /** Starts compiling the scene if needed and, without waiting, says how far it is. */
  poll: (name: SceneName) => SceneState;
  isReady: (name: SceneName) => boolean;
  /** Draws a prepared scene; `over` lays it on what was drawn before, by its premultiplied alpha. */
  draw: (name: SceneName, values: Uniforms, over?: boolean) => void;
  dispose: () => void;
}

/** Hands a program to the driver. Nothing is asked about it here: asking waits for the compiler. */
function begin(gl: WebGLRenderingContext, fragmentSource: string) {
  const program = gl.createProgram();
  const shaders = [
    [gl.VERTEX_SHADER, VERTEX_SHADER],
    [gl.FRAGMENT_SHADER, fragmentSource],
  ].map(([type, source]) => {
    const shader = gl.createShader(type as number);
    if (!shader) throw new Error('Could not create a shader');
    gl.shaderSource(shader, source as string);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    return shader;
  });
  // The same slot in every program, so the vertex attribute is set up once.
  gl.bindAttribLocation(program, 0, 'a');
  gl.linkProgram(program);
  return { program, shaders, location: null, since: performance.now() };
}

/** Reads the result, waiting for the compiler if it has not finished. */
function finish(gl: WebGLRenderingContext, { program, shaders }: ReturnType<typeof begin>) {
  for (const shader of shaders) {
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      throw new Error(gl.getShaderInfoLog(shader) ?? 'Shader did not compile');
    }
  }
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    throw new Error(gl.getProgramInfoLog(program) ?? 'Program did not link');
  }
  const location = Object.fromEntries(
    UNIFORMS.map((name) => [name, gl.getUniformLocation(program, name)]),
  );
  return { program, shaders, location };
}

/** One unseen pixel: some drivers finish a program only when it is first drawn with. */
function warmUp(gl: WebGLRenderingContext, program: WebGLProgram) {
  const texture = gl.createTexture();
  const target = gl.createFramebuffer();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
  gl.bindFramebuffer(gl.FRAMEBUFFER, target);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
  gl.viewport(0, 0, 1, 1);
  gl.useProgram(program);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
  gl.deleteFramebuffer(target);
  gl.deleteTexture(texture);
}

export function createStage(canvas: HTMLCanvasElement): Stage | null {
  const gl = canvas.getContext('webgl', { antialias: false, powerPreference: 'low-power' });
  if (!gl) return null;

  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  // One triangle that covers the whole viewport.
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

  const parallel = gl.getExtension('KHR_parallel_shader_compile');
  type Ready = ReturnType<typeof finish>;
  /** null marks a scene that failed, so it is not compiled again on every switch. */
  const programs = new Map<SceneName, Ready | ReturnType<typeof begin> | null>();
  const isDone = (entry: Ready | ReturnType<typeof begin>): entry is Ready =>
    entry.location !== null;

  const fail = (name: SceneName, error: unknown) => {
    console.warn('Hero shader unavailable, using the still background', error);
    programs.set(name, null);
  };

  /** The program, started if this is the first time it is wanted. */
  const entryOf = (name: SceneName) => {
    if (!programs.has(name)) {
      try {
        programs.set(name, begin(gl, SOURCES[name]));
      } catch (error) {
        fail(name, error);
      }
    }
    return programs.get(name) ?? null;
  };

  const prepare = (name: SceneName) => {
    const entry = entryOf(name);
    if (entry && !isDone(entry)) {
      try {
        programs.set(name, finish(gl, entry));
      } catch (error) {
        fail(name, error);
      }
    }
    return programs.get(name) !== null;
  };

  const poll = (name: SceneName): SceneState => {
    if (gl.isContextLost?.() === true) return 'failed';
    const entry = entryOf(name);
    if (!entry) return 'failed';
    if (isDone(entry)) return 'ready';
    // shortcut: without the extension the result may still block for the rest of a compile; a
    // worker with its own context would avoid that, if such a browser ever needs it.
    const done = parallel
      ? gl.getProgramParameter(entry.program, parallel.COMPLETION_STATUS_KHR)
      : performance.now() - entry.since >= UNREPORTED_WAIT_MS;
    if (!done) return 'pending';
    if (!prepare(name)) return 'failed';
    warmUp(gl, entry.program);
    return 'ready';
  };

  return {
    prepare,
    poll,
    isReady: (name) => {
      const entry = programs.get(name);
      return !!entry && isDone(entry);
    },
    draw: (name, values, over = false) => {
      const entry = programs.get(name);
      if (!entry || !isDone(entry)) return;
      const [width, height] = values.R;
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
        gl.viewport(0, 0, width, height);
      }
      if (over) {
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      } else {
        gl.disable(gl.BLEND);
      }
      gl.useProgram(entry.program);
      for (const uniform of UNIFORMS) {
        const [x, y, z] = values[uniform];
        const location = entry.location[uniform];
        if (z !== undefined) gl.uniform3f(location, x, y, z);
        else if (y !== undefined) gl.uniform2f(location, x, y);
        else gl.uniform1f(location, x);
      }
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    // The context itself is left alone: StrictMode mounts again on the same canvas.
    dispose: () => {
      gl.deleteBuffer(buffer);
      programs.forEach((entry) => {
        if (!entry) return;
        gl.deleteProgram(entry.program);
        entry.shaders.forEach((shader) => gl.deleteShader(shader));
      });
    },
  };
}
