import { useEffect, useState } from 'react';

const base = (import.meta.env.VITE_API_BASE_URL ?? '').replace(/\/$/, '');

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

type Csrf = { headerName: string; token: string };
let csrf: Promise<Csrf> | undefined;

export async function api<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers);
  const method = options.method ?? 'GET';
  const writes = !['GET', 'HEAD'].includes(method);
  if (writes) {
    csrf ??= api<Csrf>('/auth/csrf').catch((error) => { csrf = undefined; throw error; });
    const token = await csrf;
    headers.set(token.headerName, token.token);
  }
  if (options.body) headers.set('Content-Type', 'application/json');
  const timeout = AbortSignal.timeout(25000);
  const signal = options.signal ? AbortSignal.any([options.signal, timeout]) : timeout;
  let response: Response;
  try {
    response = await fetch(`${base}/api${path}`, { ...options, headers, credentials: 'include', signal });
  } catch (error) {
    if (options.signal?.aborted) throw error;
    throw new Error(timeout.aborted ? 'The request timed out. Try again.' : 'Could not connect to GameVault. Try again.');
  }
  if (!response.ok) {
    const body = await response.json().catch(() => null);
    if (response.status === 403) csrf = undefined;
    if (response.status === 401 && !path.startsWith('/auth/')) {
      window.dispatchEvent(new Event('vault-session-expired'));
    }
    throw new ApiError(response.status, body?.message ?? ({
      401: 'Sign in to continue.',
      403: 'Your security token expired. Try again.',
      404: 'That entry could not be found.',
      429: 'Too many requests. Try again in a minute.',
    }[response.status] ?? 'The request could not be completed. Try again.'));
  }
  if (['/auth/login', '/auth/register', '/auth/logout'].includes(path)) csrf = undefined;
  if (response.status === 204) return undefined as T;
  return response.json();
}

export function write<T>(path: string, method: 'POST' | 'PUT' | 'DELETE', body?: unknown) {
  return api<T>(path, { method, body: body === undefined ? undefined : JSON.stringify(body) });
}

type RequestState<T> = { path: string | null; data?: T; error?: string; pending: boolean };

export function useRequest<T>(path: string | null, revision = 0) {
  const [state, setState] = useState<RequestState<T>>({ path, pending: path !== null });
  useEffect(() => {
    const controller = new AbortController();
    setState({ path, pending: path !== null });
    if (path !== null) {
      api<T>(path, { signal: controller.signal })
        .then((data) => { if (!controller.signal.aborted) setState({ path, data, pending: false }); })
        .catch((error: unknown) => {
          if (!controller.signal.aborted) setState({ path, error: errorMessage(error), pending: false });
        });
    }
    return () => controller.abort();
  }, [path, revision]);
  return state.path === path ? state : { path, pending: path !== null };
}

export function useDebounced(value: string, delay = 350) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timeout = window.setTimeout(() => setDebounced(value), delay);
    return () => window.clearTimeout(timeout);
  }, [value, delay]);
  return debounced;
}

export function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : 'Something went wrong. Try again.';
}
