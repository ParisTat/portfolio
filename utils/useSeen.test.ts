import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useSeen } from './useSeen';

let report: (isIntersecting: boolean) => void = () => {};
const disconnect = vi.fn();

const stubObserver = () =>
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      constructor(callback: IntersectionObserverCallback) {
        report = (isIntersecting) =>
          callback([{ isIntersecting } as IntersectionObserverEntry], this as never);
      }
      observe() {}
      disconnect = disconnect;
    },
  );

afterEach(() => vi.unstubAllGlobals());

describe('useSeen', () => {
  it('turns true once the element has been on screen', () => {
    stubObserver();
    const ref = { current: document.createElement('div') };
    const { result } = renderHook(() => useSeen(ref));

    act(() => report(false));
    expect(result.current).toBe(false);

    act(() => report(true));
    expect(result.current).toBe(true);
    expect(disconnect).toHaveBeenCalled();
  });
});
