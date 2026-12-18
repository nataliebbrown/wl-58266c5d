import { afterEach, describe, expect, it, vi } from 'vitest';
import { CONNECTION_MESSAGE, TIMEOUT_MESSAGE, friendlyError, postJson } from './aiRequest';

describe('asking Sophia’s server functions', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it('never shows a raw browser or API error', () => {
    expect(friendlyError(new TypeError('Failed to fetch'), 'Try again.')).toBe('Try again.');
    expect(friendlyError(new Error('ESV API error: 429'), 'Try again.')).toBe('Try again.');
    expect(friendlyError(new Error('Sophia needs a short rest. Please try again in a little while.'))).toBe('Sophia needs a short rest. Please try again in a little while.');
  });

  it('turns no connection into a friendly error', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new TypeError('Failed to fetch'));
    await expect(postJson('https://x.test', {})).rejects.toMatchObject({ message: CONNECTION_MESSAGE, reason: 'network' });
  });

  it('gives up after the time limit', async () => {
    vi.useFakeTimers();
    vi.spyOn(globalThis, 'fetch').mockImplementation((_u, init) => new Promise((_r, reject) => init!.signal!.addEventListener('abort', () => reject(new DOMException('Aborted', 'AbortError')))));
    const p = postJson('https://x.test', {}, { timeoutMs: 1000 });
    const check = expect(p).rejects.toMatchObject({ message: TIMEOUT_MESSAGE, reason: 'timeout' });
    await vi.advanceTimersByTimeAsync(1001);
    await check;
  });

  it('passes the caller’s own cancel through as an AbortError', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation((_u, init) => new Promise((_r, reject) => init!.signal!.addEventListener('abort', () => reject(new DOMException('Aborted', 'AbortError')))));
    const ctrl = new AbortController();
    const p = postJson('https://x.test', {}, { signal: ctrl.signal });
    ctrl.abort();
    await expect(p).rejects.toMatchObject({ name: 'AbortError' });
  });
});
