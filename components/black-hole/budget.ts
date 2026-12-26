// Decides what to do on a device that cannot draw the hero smoothly: a lower resolution first and,
// if that is not enough, a still frame. Feed it the time from each drawn frame to the next one.
const WINDOW = 20;
const SLOW_MS = 60;
/** A longer gap is a suspended tab or a debugger, not the cost of drawing. */
const SUSPENDED_MS = 1000;

export function createFrameBudget(): (ms: number) => 'lower' | 'stop' | null {
  let count = 0;
  let total = 0;
  let lowered = false;
  let settled = false;
  return (ms) => {
    if (settled || ms > SUSPENDED_MS) return null;
    count += 1;
    total += ms;
    if (count < WINDOW) return null;
    const slow = total / count > SLOW_MS;
    count = 0;
    total = 0;
    settled = !slow || lowered;
    if (!slow) return null;
    if (lowered) return 'stop';
    lowered = true;
    return 'lower';
  };
}
