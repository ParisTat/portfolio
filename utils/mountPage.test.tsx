import { act } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { mountPage } from './mountPage';
import { scrollToHash } from './scrollToHash';

const scrollIntoView = vi.fn();

const mount = (hash: string, type = 'navigate') => {
  window.history.replaceState(null, '', hash || '/');
  Element.prototype.scrollIntoView = scrollIntoView;
  vi.spyOn(performance, 'getEntriesByType').mockReturnValue([
    { type } as unknown as PerformanceEntry,
  ]);
  const element = document.body.appendChild(document.createElement('div'));
  act(() => mountPage(element, <p id={hash.slice(1) || 'x'}>content</p>));
  return element;
};

afterEach(() => {
  document.body.innerHTML = '';
  scrollIntoView.mockClear();
  vi.restoreAllMocks();
});

describe('mountPage', () => {
  it('renders the page', () => {
    expect(mount('').textContent).toBe('content');
    expect(scrollIntoView).not.toHaveBeenCalled();
  });

  it.each(['#project-ever-after', '#contact'])('jumps to %s on arrival', (hash) => {
    mount(hash);

    expect(scrollIntoView).toHaveBeenCalledWith({ block: 'start', behavior: 'instant' });
  });

  it('gives a project card the margin that centres it', () => {
    vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(400);

    const element = mount('#project-ever-after');

    expect(element.querySelector('p')?.style.scrollMarginTop).toBe(
      `${(window.innerHeight - 400) / 2}px`,
    );
  });

  it('ignores a hash that matches nothing', () => {
    window.history.replaceState(null, '', '#nothing');

    scrollToHash();

    expect(scrollIntoView).not.toHaveBeenCalled();
  });

  it.each(['reload', 'back_forward'])('leaves the scroll position alone on %s', (type) => {
    mount('#contact', type);

    expect(scrollIntoView).not.toHaveBeenCalled();
  });
});
