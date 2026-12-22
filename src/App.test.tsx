// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import App from './App';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

it('shows controls, starts a game, and cleans up its animation frame', () => {
  const cancel = vi.fn();
  vi.stubGlobal('requestAnimationFrame', () => 42);
  vi.stubGlobal('cancelAnimationFrame', cancel);
  const { unmount } = render(<App />);
  expect(containerText(screen.getByText('Lives:').parentElement)).toBe('Lives: 3');
  expect(screen.getByText('Left / right to rotate')).toBeTruthy();
  expect(screen.getByText('Up to thrust')).toBeTruthy();
  expect(screen.getByText('Space to fire')).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: 'Start game' }));
  expect(screen.queryByRole('button', { name: 'Start game' })).toBeNull();
  fireEvent.keyDown(window, { code: 'Space' });
  unmount();
  expect(cancel).toHaveBeenCalledWith(42);
});

function containerText(element: Element | null): string {
  return element?.textContent?.replace(/\s+/g, ' ').trim() ?? '';
}

it('renders the original cannon halves and animated zapper', () => {
  vi.stubGlobal('requestAnimationFrame', () => 1);
  vi.stubGlobal('cancelAnimationFrame', () => {});
  const { container } = render(<App />);
  const paths = container.querySelectorAll('.enemy path');
  expect(paths).toHaveLength(3);
  expect(paths[0].getAttribute('transform')).toBe('matrix(1 0 0 1 10.75 -14.85)');
  expect(paths[1].getAttribute('transform')).toBe('matrix(1 0 0 -1 10.75 14.65)');
  expect(paths[2].getAttribute('d')).toBe('M-21.2-0.5l-4.5,15 M-21.2-0.5l-4.5-15');
  expect(paths[2].classList.contains('zapper')).toBe(true);
});

it('advances the game on animation frames and handles keyboard input', () => {
  let callback: FrameRequestCallback = () => {};
  vi.stubGlobal('requestAnimationFrame', (next: FrameRequestCallback) => { callback = next; return 1; });
  vi.stubGlobal('cancelAnimationFrame', () => {});
  const { container } = render(<App />);
  fireEvent.click(screen.getByRole('button', { name: 'Start game' }));
  const initial = container.querySelector('.ship')?.getAttribute('transform');
  fireEvent.keyDown(window, { code: 'ArrowUp' });
  act(() => {
    callback(0);
    for (let frame = 1; frame <= 20; frame++) callback(frame * 1000 / 60);
  });
  fireEvent.keyUp(window, { code: 'ArrowUp' });
  expect(container.querySelector('.ship')?.getAttribute('transform')).not.toBe(initial);
  fireEvent.keyDown(window, { code: 'Space' });
  expect(container.querySelector('.bullet')).toBeTruthy();
});

it('advances at the same rate on 60 Hz and 120 Hz displays', () => {
  const simulate = (refreshRate: number) => {
    let callback: FrameRequestCallback = () => {};
    vi.stubGlobal('requestAnimationFrame', (next: FrameRequestCallback) => { callback = next; return 1; });
    vi.stubGlobal('cancelAnimationFrame', () => {});
    const { container, unmount } = render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'Start game' }));
    fireEvent.keyDown(window, { code: 'ArrowRight' });
    act(() => {
      callback(0);
      for (let frame = 1; frame <= refreshRate; frame++) callback(frame * 1000 / refreshRate);
    });
    const transform = container.querySelector('.ship')?.getAttribute('transform');
    const angle = Number(transform?.match(/rotate\(([^)]+)\)/)?.[1]);
    unmount();
    return angle;
  };
  expect(simulate(60)).toBeCloseTo(simulate(120), 6);
});
