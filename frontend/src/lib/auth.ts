import { z } from 'zod';

/* =========================================================
   PLATFORM USER ROLE
   ========================================================= */

export const userRoleSchema = z.enum([
  'SUPER_ADMIN',
  'PARTICIPANT',
]);

export type UserRole = z.infer<typeof userRoleSchema>;

/* =========================================================
   ORGANIZATION ROLE
   ========================================================= */

export const organizationRoleSchema = z.enum([
  'OWNER',
  'ADMIN',
  'ORGANIZER',
  'STAFF',
  'PARTICIPANT',
]);

export type OrganizationRole = z.infer<
  typeof organizationRoleSchema
>;

/* =========================================================
   ORGANIZATION
   ========================================================= */

export const organizationSchema = z.object({
  id: z.number().int().positive(),
  name: z.string().min(1),
  slug: z.string().min(1),
  logo: z.string().nullable().optional(),
  role: organizationRoleSchema,
  joinedAt: z.string(),
});

export type Organization = z.infer<
  typeof organizationSchema
>;

/* =========================================================
   USER
   ========================================================= */

export const userSchema = z.object({
  id: z.number().int().positive(),
  name: z.string().min(1),
  email: z.string().email(),
  role: userRoleSchema,
});

export type User = z.infer<typeof userSchema>;

/* =========================================================
   REGISTER
   ========================================================= */

export const registerSchema = z
  .object({
    name: z
      .string()
      .min(2, 'Name must be at least 2 characters'),

    email: z
      .string()
      .email('Please enter a valid email address'),

    password: z
      .string()
      .min(6, 'Password must be at least 6 characters'),

    confirmPassword: z
      .string()
      .min(1, 'Please confirm your password'),
  })
  .refine(
    (data) => data.password === data.confirmPassword,
    {
      message: 'Passwords do not match',
      path: ['confirmPassword'],
    },
  );

export type RegisterData = z.infer<
  typeof registerSchema
>;

/* =========================================================
   AUTH RESPONSE
   ========================================================= */

export const authResponseSchema = z.object({
  message: z.string(),

  accessToken: z
    .string()
    .min(1),

  user: userSchema,

  organizations: z.array(
    organizationSchema,
  ),
});

export type AuthResponse = z.infer<
  typeof authResponseSchema
>;

/* =========================================================
   LOGIN
   ========================================================= */

export const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .email('Please enter a valid email address'),

  password: z
    .string()
    .min(1, 'Password is required'),
});

export type LoginData = z.infer<
  typeof loginSchema
>;

/* =========================================================
   STORAGE KEYS
   ========================================================= */

const TOKEN_KEY = 'accessToken';
const USER_KEY = 'user';
const ORGANIZATIONS_KEY = 'organizations';

const COOKIE_NAME = 'eventx_token';

const COOKIE_MAX_AGE =
  60 * 60 * 24 * 7; // 7 days


/* =========================================================
   JWT HELPERS
   ========================================================= */

function decodeJwtPayload(
  token: string,
): Record<string, unknown> | null {
  try {
    const base64 = token.split('.')[1];

    if (!base64) {
      return null;
    }

    const normalized = base64
      .replace(/-/g, '+')
      .replace(/_/g, '/');

    const padded = normalized.padEnd(
      normalized.length +
        ((4 - (normalized.length % 4)) % 4),
      '=',
    );

    const json = decodeURIComponent(
      atob(padded)
        .split('')
        .map(
          (c) =>
            '%' +
            ('00' +
              c.charCodeAt(0).toString(16)
            ).slice(-2),
        )
        .join(''),
    );

    return JSON.parse(json);
  } catch {
    return null;
  }
}

function isTokenExpired(
  token: string,
): boolean {
  const payload = decodeJwtPayload(token);

  if (!payload) {
    return true;
  }

  if (typeof payload.exp !== 'number') {
    return true;
  }

  return (
    payload.exp * 1000 <= Date.now()
  );
}


/* =========================================================
   COOKIE HELPERS
   ========================================================= */

function setAuthCookie(
  token: string,
) {
  if (typeof document === 'undefined') {
    return;
  }

  document.cookie =
    `${COOKIE_NAME}=${token}; ` +
    `path=/; ` +
    `max-age=${COOKIE_MAX_AGE}; ` +
    `SameSite=Lax`;
}

function clearAuthCookie() {
  if (typeof document === 'undefined') {
    return;
  }

  document.cookie =
    `${COOKIE_NAME}=; ` +
    `path=/; ` +
    `expires=Thu, 01 Jan 1970 00:00:00 GMT`;
}


/* =========================================================
   SAVE AUTH
   ========================================================= */

export function saveAuth(
  data: AuthResponse,
) {
  const validatedData =
    authResponseSchema.safeParse(data);

  if (!validatedData.success) {
    console.error(
      'Invalid authentication data:',
      validatedData.error.flatten(),
    );

    throw new Error(
      'Invalid authentication response',
    );
  }

  if (typeof window === 'undefined') {
    return;
  }

  const {
    accessToken,
    user,
    organizations,
  } = validatedData.data;

  if (isTokenExpired(accessToken)) {
    console.error(
      'Refusing to save expired token',
    );

    throw new Error(
      'Token is already expired',
    );
  }

  localStorage.setItem(
    TOKEN_KEY,
    accessToken,
  );

  localStorage.setItem(
    USER_KEY,
    JSON.stringify(user),
  );

  localStorage.setItem(
    ORGANIZATIONS_KEY,
    JSON.stringify(organizations),
  );

  setAuthCookie(accessToken);
}


/* =========================================================
   GET TOKEN
   ========================================================= */

export function getToken(): string | null {
  if (typeof window === 'undefined') {
    return null;
  }

  const token =
    localStorage.getItem(TOKEN_KEY);

  if (!token) {
    return null;
  }

  if (isTokenExpired(token)) {
    clearAuth();
    return null;
  }

  return token;
}


/* =========================================================
   GET USER
   ========================================================= */

export function getUser(): User | null {
  if (typeof window === 'undefined') {
    return null;
  }

  const token =
    localStorage.getItem(TOKEN_KEY);

  const userRaw =
    localStorage.getItem(USER_KEY);

  if (!token || !userRaw) {
    if (token || userRaw) {
      clearAuth();
    }

    return null;
  }

  if (isTokenExpired(token)) {
    clearAuth();
    return null;
  }

  try {
    const parsed: unknown =
      JSON.parse(userRaw);

    const result =
      userSchema.safeParse(parsed);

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


/* =========================================================
   GET ORGANIZATIONS
   ========================================================= */

export function getOrganizations(): Organization[] {
  if (typeof window === 'undefined') {
    return [];
  }

  const raw =
    localStorage.getItem(
      ORGANIZATIONS_KEY,
    );

  if (!raw) {
    return [];
  }

  try {
    const parsed: unknown =
      JSON.parse(raw);

    const result =
      z
        .array(organizationSchema)
        .safeParse(parsed);

    if (!result.success) {
      console.error(
        'Invalid stored organizations:',
        result.error.flatten(),
      );

      localStorage.removeItem(
        ORGANIZATIONS_KEY,
      );

      return [];
    }

    return result.data;
  } catch {
    localStorage.removeItem(
      ORGANIZATIONS_KEY,
    );

    return [];
  }
}


/* =========================================================
   GET CURRENT ORGANIZATION
   ========================================================= */

export function getCurrentOrganization():
  Organization | null {
  const organizations =
    getOrganizations();

  return organizations[0] ?? null;
}


/* =========================================================
   LOGOUT
   ========================================================= */

export function logout() {
  clearAuth();
}


/* =========================================================
   CLEAR AUTH
   ========================================================= */

function clearAuth() {
  if (typeof window === 'undefined') {
    return;
  }

  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
  localStorage.removeItem(
    ORGANIZATIONS_KEY,
  );

  clearAuthCookie();
}