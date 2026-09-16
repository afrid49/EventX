import { z } from 'zod';

export const userRoleSchema = z.enum([
  'ADMIN',
  'ORGANIZER',
  'PARTICIPANT',
]);

export type UserRole = z.infer<typeof userRoleSchema>;

export const userSchema = z.object({
  id: z.number().int().positive(),
  name: z.string().min(1),
  email: z.string().email(),
  role: userRoleSchema,
});

export type User = z.infer<typeof userSchema>;

export const registerSchema = z
  .object({
    name: z.string().min(2, 'Name must be at least 2 characters'),
    email: z.string().email('Please enter a valid email address'),
    password: z.string().min(6, 'Password must be at least 6 characters'),
    confirmPassword: z.string().min(1, 'Please confirm your password'),
    role: z.enum(['PARTICIPANT', 'ORGANIZER']),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

export type RegisterData = z.infer<typeof registerSchema>;

export const authResponseSchema = z.object({
  message: z.string(),
  accessToken: z.string().min(1),
  user: userSchema,
});

export type AuthResponse = z.infer<typeof authResponseSchema>;

export const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .email('Please enter a valid email address'),

  password: z
    .string()
    .min(1, 'Password is required'),
});

export type LoginData = z.infer<typeof loginSchema>;
/* ──────────────────────────────────────────────────────────────
   Storage keys — change in ONE place if needed
   ────────────────────────────────────────────────────────────── */
const TOKEN_KEY = 'accessToken';
const USER_KEY = 'user';
const COOKIE_NAME = 'eventx_token';
const COOKIE_MAX_AGE = 60 * 60 * 24 * 7; // 7 days (seconds)

/* ──────────────────────────────────────────────────────────────
   JWT helpers — no library needed
   ────────────────────────────────────────────────────────────── */

/**
 * Decode a JWT payload. Returns null if the token is malformed.
 * Does NOT verify the signature — that's the server's job.
 */
function decodeJwtPayload(token: string): Record<string, unknown> | null {
  try {
    const base64 = token.split('.')[1];
    if (!base64) return null;

    // Handle URL-safe base64
    const normalized = base64.replace(/-/g, '+').replace(/_/g, '/');
    const padded = normalized.padEnd(
      normalized.length + ((4 - (normalized.length % 4)) % 4),
      '=',
    );

    const json = decodeURIComponent(
      atob(padded)
        .split('')
        .map(
          (c) =>
            '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2),
        )
        .join(''),
    );

    return JSON.parse(json);
  } catch {
    return null;
  }
}

/**
 * Returns true if the token has an `exp` claim in the past,
 * OR if the token can't be decoded at all.
 */
function isTokenExpired(token: string): boolean {
  const payload = decodeJwtPayload(token);
  if (!payload) return true;
  if (typeof payload.exp !== 'number') return true; // no exp = treat as invalid
  return payload.exp * 1000 <= Date.now();
}

/* ──────────────────────────────────────────────────────────────
   Cookie helpers — used by Next.js middleware
   ────────────────────────────────────────────────────────────── */

function setAuthCookie(token: string) {
  if (typeof document === 'undefined') return;
  document.cookie = `${COOKIE_NAME}=${token}; path=/; max-age=${COOKIE_MAX_AGE}; SameSite=Lax`;
}

function clearAuthCookie() {
  if (typeof document === 'undefined') return;
  document.cookie = `${COOKIE_NAME}=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT`;
}

/* ──────────────────────────────────────────────────────────────
   Public API
   ────────────────────────────────────────────────────────────── */

export function saveAuth(data: AuthResponse) {
  const validatedData = authResponseSchema.safeParse(data);

  if (!validatedData.success) {
    console.error(
      'Invalid authentication data:',
      validatedData.error.flatten(),
    );
    throw new Error('Invalid authentication response');
  }

  if (typeof window === 'undefined') return;

  const { accessToken, user } = validatedData.data;

  // Refuse to store an already-expired token
  if (isTokenExpired(accessToken)) {
    console.error('Refusing to save expired token');
    throw new Error('Token is already expired');
  }

  localStorage.setItem(TOKEN_KEY, accessToken);
  localStorage.setItem(USER_KEY, JSON.stringify(user));

  // Also set a cookie so middleware can see it
  setAuthCookie(accessToken);
}

export function getToken(): string | null {
  if (typeof window === 'undefined') return null;

  const token = localStorage.getItem(TOKEN_KEY);
  if (!token) return null;

  // Auto-clear expired tokens on read
  if (isTokenExpired(token)) {
    clearAuth();
    return null;
  }

  return token;
}

export function getUser(): User | null {
  if (typeof window === 'undefined') return null;

  const token = localStorage.getItem(TOKEN_KEY);
  const userRaw = localStorage.getItem(USER_KEY);

  // Not authenticated: missing either piece = wipe and return null
  if (!token || !userRaw) {
    if (token || userRaw) clearAuth();
    return null;
  }

  // Token expired → wipe everything and report "not logged in"
  if (isTokenExpired(token)) {
    clearAuth();
    return null;
  }

  // Validate the user object shape
  try {
    const parsed: unknown = JSON.parse(userRaw);
    const result = userSchema.safeParse(parsed);

    if (!result.success) {
      console.error(
        'Invalid stored user data:',
        result.error.flatten(),
      );
      clearAuth();
      return null;
    }

    return result.data;
  } catch {
    clearAuth();
    return null;
  }
}

export function logout() {
  clearAuth();
}

function clearAuth() {
  if (typeof window === 'undefined') return;
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
  clearAuthCookie();
}