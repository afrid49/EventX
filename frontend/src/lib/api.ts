
import axios, {
  AxiosHeaders,
  type InternalAxiosRequestConfig,
} from 'axios';

import { STORAGE_KEYS } from './storage-keys';

const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000'
).replace(/\/+$/, '');

const AUTH_UPDATED_EVENT = 'eventx:auth-updated';
const AUTH_LOGOUT_EVENT = 'eventx:auth-logout';
const REFRESH_LOCK_NAME = 'eventx-auth-refresh';

interface RetryableRequestConfig extends InternalAxiosRequestConfig {
  _retry?: boolean;
  _sentAccessToken?: string | null;
}

interface RefreshResponse {
  accessToken: string;
}

const api = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  timeout: 30_000,
  headers: {
    Accept: 'application/json',
  },
});

const refreshClient = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  timeout: 15_000,
  headers: {
    Accept: 'application/json',
    'Content-Type': 'application/json',
  },
});

let refreshPromise: Promise<string> | null = null;
let authGeneration = 0;

function isBrowser(): boolean {
  return typeof window !== 'undefined';
}

function dispatchAuthUpdated(): void {
  if (!isBrowser()) return;

  window.dispatchEvent(new CustomEvent(AUTH_UPDATED_EVENT));
}

function clearLocalSession(): void {
  if (!isBrowser()) return;

  for (const key of Object.values(STORAGE_KEYS)) {
    localStorage.removeItem(key);
  }

  authGeneration += 1;

  window.dispatchEvent(new CustomEvent(AUTH_LOGOUT_EVENT));
  dispatchAuthUpdated();
}

function redirectToLogin(): void {
  if (!isBrowser()) return;

  const currentPath =
    window.location.pathname + window.location.search;

  const isAuthPage =
    window.location.pathname === '/login' ||
    window.location.pathname === '/register';

  clearLocalSession();

  if (isAuthPage) return;

  const redirect = encodeURIComponent(currentPath);

  window.location.replace(`/login?redirect=${redirect}`);
}

function isAuthEndpoint(url?: string): boolean {
  if (!url) return false;

  let pathname: string;

  try {
    pathname = new URL(url, API_BASE_URL).pathname;
  } catch {
    pathname = url.split('?')[0];
  }

  pathname = pathname.replace(/\/+$/, '');

  const authEndpoints = [
    '/auth/login',
    '/auth/register',
    '/auth/refresh',
    '/auth/logout',
    '/auth/forgot-password',
    '/auth/reset-password',
    '/auth/verify-email',
    '/auth/resend-verification',
  ];

  return authEndpoints.some(
    (endpoint) =>
      pathname === endpoint || pathname.endsWith(endpoint),
  );
}

function isInvalidRefreshSession(error: unknown): boolean {
  return (
    axios.isAxiosError(error) &&
    (error.response?.status === 401 ||
      error.response?.status === 403)
  );
}

function getStoredAccessToken(): string | null {
  if (!isBrowser()) return null;

  return localStorage.getItem(STORAGE_KEYS.accessToken);
}

function setStoredAccessToken(token: string): void {
  if (!isBrowser()) return;

  localStorage.setItem(STORAGE_KEYS.accessToken, token);
  dispatchAuthUpdated();
}

async function withCrossTabRefreshLock<T>(
  callback: () => Promise<T>,
): Promise<T> {
  if (typeof navigator === 'undefined' || !navigator.locks) {
    return callback();
  }

  return navigator.locks.request(
    REFRESH_LOCK_NAME,
    { mode: 'exclusive' },
    callback,
  );
}

/**
 * Refreshes the access token using the HttpOnly refresh cookie.
 *
 * expectedToken is the token used by the request that received 401.
 * If another request or tab has already refreshed it, reuse the newer
 * token instead of performing another refresh.
 */
export async function refreshAccessToken(
  expectedToken?: string | null,
): Promise<string> {
  if (!isBrowser()) {
    throw new Error('Token refresh is only available in the browser');
  }

  if (refreshPromise) {
    return refreshPromise;
  }

  const generationAtStart = authGeneration;

  refreshPromise = withCrossTabRefreshLock(async () => {
    if (generationAtStart !== authGeneration) {
      throw new Error(
        'Authentication state changed during token refresh',
      );
    }

    const currentToken = getStoredAccessToken();

    if (
      currentToken &&
      expectedToken !== undefined &&
      currentToken !== expectedToken
    ) {
      return currentToken;
    }

    const response = await refreshClient.post<RefreshResponse>(
      '/auth/refresh',
    );

    const newAccessToken = response.data?.accessToken;

    if (
      typeof newAccessToken !== 'string' ||
      newAccessToken.length === 0
    ) {
      throw new Error('Invalid token refresh response');
    }

    if (generationAtStart !== authGeneration) {
      throw new Error(
        'Authentication state changed during token refresh',
      );
    }

    setStoredAccessToken(newAccessToken);

    return newAccessToken;
  }).finally(() => {
    refreshPromise = null;
  });

  return refreshPromise;
}

// Invalidate pending refresh work when another tab logs out.
if (isBrowser()) {
  window.addEventListener(AUTH_LOGOUT_EVENT, () => {
    authGeneration += 1;
  });

  window.addEventListener('storage', (event: StorageEvent) => {
    if (
      event.key === STORAGE_KEYS.accessToken &&
      event.newValue === null
    ) {
      authGeneration += 1;
    }
  });
}

api.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    if (!isBrowser()) return config;

    const request = config as RetryableRequestConfig;
    const token = getStoredAccessToken();

    request._sentAccessToken = token;

    const headers = AxiosHeaders.from(request.headers);

    if (token) {
      headers.set('Authorization', `Bearer ${token}`);
    } else {
      headers.delete('Authorization');
    }

    const activeOrganizationId = localStorage.getItem(
      STORAGE_KEYS.activeOrganizationId,
    );

    if (activeOrganizationId) {
      headers.set('x-organization-id', activeOrganizationId);
    } else {
      headers.delete('x-organization-id');
    }

    request.headers = headers;

    return request;
  },
);

api.interceptors.response.use(
  (response) => response,
  async (error: unknown) => {
    if (
      !axios.isAxiosError(error) ||
      !isBrowser() ||
      error.response?.status !== 401
    ) {
      return Promise.reject(error);
    }

    const originalRequest = error.config as
      | RetryableRequestConfig
      | undefined;

    if (
      !originalRequest ||
      isAuthEndpoint(originalRequest.url)
    ) {
      return Promise.reject(error);
    }

    if (originalRequest._retry) {
      redirectToLogin();
      return Promise.reject(error);
    }

    originalRequest._retry = true;

    const currentToken = getStoredAccessToken();

    // Another request or tab may already have refreshed the token.
    if (
      currentToken &&
      originalRequest._sentAccessToken !== undefined &&
      currentToken !== originalRequest._sentAccessToken
    ) {
      const headers = AxiosHeaders.from(originalRequest.headers);

      headers.set('Authorization', `Bearer ${currentToken}`);
      originalRequest.headers = headers;

      return api(originalRequest);
    }

    try {
      const newAccessToken = await refreshAccessToken(
        originalRequest._sentAccessToken,
      );

      const headers = AxiosHeaders.from(originalRequest.headers);

      headers.set('Authorization', `Bearer ${newAccessToken}`);
      originalRequest.headers = headers;

      return api(originalRequest);
    } catch (refreshError) {
      // Only confirmed invalid refresh sessions trigger logout.
      // Network errors and server errors remain recoverable.
      if (isInvalidRefreshSession(refreshError)) {
        redirectToLogin();
      }

      return Promise.reject(refreshError);
    }
  },
);

export default api;
