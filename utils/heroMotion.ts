// The hero's pause control, shared with the phone menu in the header. The hero owns the state and
// publishes it; null means there is no animation to pause.
import { useSyncExternalStore } from 'react';

export interface HeroMotion {
  running: boolean;
  toggle: () => void;
}

let current: HeroMotion | null = null;
const listeners = new Set<() => void>();

export function publishHeroMotion(motion: HeroMotion | null): void {
  current = motion;
  listeners.forEach((listener) => listener());
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

export const useHeroMotion = (): HeroMotion | null =>
  useSyncExternalStore(subscribe, () => current);
