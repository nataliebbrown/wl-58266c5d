// ============ Asking Sophia's server functions, with a time limit ============
//
// Every AI request gets a client-side time limit (and a clear, friendly error),
// so the page never waits forever and never shows a raw "Failed to fetch".

/** Most of Sophia's functions answer well within this */
export const AI_TIMEOUT_MS = 60_000;
/** Teaching a block can legitimately take ~35 seconds */
export const TEACHING_TIMEOUT_MS = 75_000;

export const CONNECTION_MESSAGE = 'Couldn’t reach Sophia. Check your connection and try again.';
export const TIMEOUT_MESSAGE = 'Sophia is taking longer than usual. Please try again in a moment.';
export const GENERIC_MESSAGE = 'Something went wrong. Please try again.';

/** A failure worth showing as it is (already friendly) */
export class AiRequestError extends Error {
  constructor(message: string, readonly reason: 'timeout' | 'network' | 'server' = 'server') {
    super(message);
    this.name = 'AiRequestError';
  }
}

/** Browser and runtime messages that should never reach the page */
const RAW = /failed to fetch|networkerror|load failed|network request failed|typeerror|unexpected token|json|api error|\b[45]\d\d\b/i;

/** What to show for an error: friendly messages as they are, anything raw replaced */
export function friendlyError(e: unknown, fallback = GENERIC_MESSAGE): string {
  if (e instanceof AiRequestError) return e.message;
  const msg = e instanceof Error ? e.message : typeof e === 'string' ? e : '';
  if (!msg || RAW.test(msg)) return fallback;
  return msg;
}

/**
 * POST JSON to a server function and read its JSON reply, within a time limit.
 * Resolves with the response's status and body (an empty object when it isn't JSON).
 * Throws AiRequestError on a timeout or no connection; an AbortError when `signal` aborts.
 */
export async function postJson<T = Record<string, unknown>>(
  url: string,
  payload: unknown,
  opts: { timeoutMs?: number; signal?: AbortSignal; headers?: Record<string, string> } = {},
): Promise<{ ok: boolean; status: number; body: T }> {
  const controller = new AbortController();
  let timedOut = false;
  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, opts.timeoutMs ?? AI_TIMEOUT_MS);
  const onAbort = () => controller.abort();
  if (opts.signal) {
    if (opts.signal.aborted) controller.abort();
    else opts.signal.addEventListener('abort', onAbort, { once: true });
  }
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
        ...opts.headers,
      },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });
    const body = (await res.json().catch(() => {
      if (controller.signal.aborted) throw new DOMException('Aborted', 'AbortError');
      return {};
    })) as T;
    return { ok: res.ok, status: res.status, body };
  } catch (e) {
    if (timedOut) throw new AiRequestError(TIMEOUT_MESSAGE, 'timeout');
    if ((e as Error)?.name === 'AbortError') throw e;
    throw new AiRequestError(CONNECTION_MESSAGE, 'network');
  } finally {
    clearTimeout(timer);
    opts.signal?.removeEventListener('abort', onAbort);
  }
}

/** The server's own error message when it gave one (they're written for people), else a fallback */
export function serverMessage(body: unknown, fallback: string): string {
  const err = (body as { error?: unknown } | null)?.error;
  return typeof err === 'string' && err.trim() && !RAW.test(err) ? err : fallback;
}
