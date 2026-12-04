export class ApiError extends Error {
  status: number;
  isAborted?: boolean;

  constructor(message: string, status: number, isAborted = false) {
    super(message);
    this.status = status;
    this.isAborted = isAborted;
  }
}

export interface ApiRequestOptions extends RequestInit {
  timeoutMs?: number;
  deduplicate?: boolean;
}

const DEFAULT_TIMEOUT_MS = 15000;
const AUTH_TOKEN_STORAGE_KEY = 'adukkala_auth_token_v1';
const inFlightGetRequests = new Map<string, Promise<unknown>>();
let memoryAuthToken: string | null = null;

export function getAuthToken(): string | null {
  if (memoryAuthToken) return memoryAuthToken;
  if (typeof window === 'undefined') return null;
  try {
    const stored = window.sessionStorage.getItem(AUTH_TOKEN_STORAGE_KEY);
    memoryAuthToken = stored && stored.trim() ? stored.trim() : null;
    return memoryAuthToken;
  } catch {
    return null;
  }
}

export function setAuthToken(token: string | null): void {
  const normalized = token && token.trim() ? token.trim() : null;
  memoryAuthToken = normalized;
  if (typeof window === 'undefined') return;
  try {
    if (normalized) {
      window.sessionStorage.setItem(AUTH_TOKEN_STORAGE_KEY, normalized);
    } else {
      window.sessionStorage.removeItem(AUTH_TOKEN_STORAGE_KEY);
    }
  } catch {
    // ignore storage errors
  }
}

const DEFAULT_PRODUCTION_API_URL = 'https://adukkalabackend.onrender.com/api';

export function getRawApiBaseUrl(): string {
  const configured = import.meta.env.VITE_API_URL;
  if (typeof configured === 'string' && configured.trim()) {
    return configured.trim().replace(/\/+$/, '');
  }
  return import.meta.env.PROD ? DEFAULT_PRODUCTION_API_URL : '';
}

export function resolveApiUrl(path: string): string {
  if (/^https?:\/\//i.test(path)) {
    return path;
  }
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const base = getRawApiBaseUrl();
  if (!base) {
    return normalizedPath;
  }
  // Avoid duplicating /api when VITE_API_URL ends with /api and callers pass /api/...
  if (base.endsWith('/api') && (normalizedPath === '/api' || normalizedPath.startsWith('/api/'))) {
    return `${base}${normalizedPath.slice(4)}`;
  }
  return `${base}${normalizedPath}`;
}

export async function apiRequest<T>(path: string, options: ApiRequestOptions = {}): Promise<T> {
  const {
    timeoutMs = DEFAULT_TIMEOUT_MS,
    deduplicate = true,
    headers: customHeaders,
    signal: callerSignal,
    ...restOptions
  } = options;

  const targetUrl = resolveApiUrl(path);
  const method = String(restOptions.method || 'GET').toUpperCase();
  const canDedupe = method === 'GET' && deduplicate && !callerSignal;

  if (canDedupe) {
    const existing = inFlightGetRequests.get(targetUrl);
    if (existing) {
      return existing as Promise<T>;
    }
  }

  const execute = async (): Promise<T> => {
    const controller = new AbortController();
    let timedOut = false;

    const timeoutId =
      timeoutMs > 0
        ? window.setTimeout(() => {
            timedOut = true;
            controller.abort();
          }, timeoutMs)
        : null;

    const onCallerAbort = () => controller.abort();
    if (callerSignal) {
      if (callerSignal.aborted) {
        if (timeoutId !== null) window.clearTimeout(timeoutId);
        throw new ApiError('Request cancelled.', 0, true);
      }
      callerSignal.addEventListener('abort', onCallerAbort, { once: true });
    }

    try {
      const mergedHeaders = new Headers({
        'Content-Type': 'application/json',
        'X-Requested-With': 'XMLHttpRequest'
      });
      const authToken = getAuthToken();
      if (authToken && !mergedHeaders.has('Authorization')) {
        mergedHeaders.set('Authorization', `Bearer ${authToken}`);
      }
      if (customHeaders) {
        new Headers(customHeaders).forEach((value, key) => {
          mergedHeaders.set(key, value);
        });
      }

      const res = await fetch(targetUrl, {
        credentials: 'include',
        ...restOptions,
        method,
        headers: mergedHeaders,
        signal: controller.signal
      });

      const text = await res.text();
      let data: Record<string, unknown> = {};
      try {
        data = text ? JSON.parse(text) : {};
      } catch {
        data = {};
      }

      if (!res.ok) {
        const message =
          (typeof data.error === 'string' && data.error) ||
          `Request failed with status ${res.status}`;
        throw new ApiError(message, res.status);
      }

      return data as T;
    } catch (err) {
      if (err instanceof ApiError) throw err;
      if (err instanceof DOMException && err.name === 'AbortError') {
        if (timedOut) {
          throw new ApiError('Request timed out. Please check your connection and try again.', 408);
        }
        throw new ApiError('Request cancelled.', 0, true);
      }
      throw new ApiError('Network error. Please verify your connection and try again.', 0);
    } finally {
      if (timeoutId !== null) window.clearTimeout(timeoutId);
      if (callerSignal) callerSignal.removeEventListener('abort', onCallerAbort);
    }
  };

  if (!canDedupe) {
    return execute();
  }

  const promise = execute().finally(() => {
    inFlightGetRequests.delete(targetUrl);
  });
  inFlightGetRequests.set(targetUrl, promise);
  return promise;
}
