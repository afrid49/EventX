
'use client';

import axios from 'axios';
import { z } from 'zod';

import type {
  AuthResponse,
  User,
  OrganizationRole,
} from '@/types/auth';
import type { Organization } from '@/types/organization';

import { STORAGE_KEYS } from './storage-keys';

export const registerSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters'),
  email: z.string().trim().email('Please enter a valid email'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

export type RegisterFormData = z.infer<typeof registerSchema>;

const AUTH_UPDATED_EVENT = 'eventx:auth-updated';
const AUTH_LOGOUT_EVENT = 'eventx:auth-logout';

const ORG_ROLE_RANK: Record<OrganizationRole, number> = {
  OWNER: 5,
  ADMIN: 4,
  ORGANIZER: 3,
  STAFF: 2,
  PARTICIPANT: 1,
};

function isBrowser(): boolean {
  return typeof window !== 'undefined';
}

function dispatchAuthUpdated(): void {
  if (!isBrowser()) return;
  window.dispatchEvent(new CustomEvent(AUTH_UPDATED_EVENT));
}

function decodeJwtPayload(token: string): { exp?: number } | null {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;

    const base64 = parts[1]
      .replace(/-/g, '+')
      .replace(/_/g, '/');

    const padded = base64.padEnd(
      base64.length + ((4 - (base64.length % 4)) % 4),
      '=',
    );

    const binary = atob(padded);
    const bytes = Uint8Array.from(binary, (character) =>
      character.charCodeAt(0),
    );

    return JSON.parse(new TextDecoder().decode(bytes)) as {
      exp?: number;
    };
  } catch {
    return null;
  }
}

function isValidUser(value: unknown): value is User {
  if (!value || typeof value !== 'object') return false;

  const user = value as Record<string, unknown>;

  return (
    Number.isInteger(user.id) &&
    typeof user.name === 'string' &&
    typeof user.email === 'string' &&
    (user.role === 'SUPER_ADMIN' || user.role === 'PARTICIPANT')
  );
}

function isValidOrganization(value: unknown): value is Organization {
  if (!value || typeof value !== 'object') return false;

  const organization = value as Record<string, unknown>;

  return (
    Number.isInteger(organization.id) &&
    typeof organization.name === 'string' &&
    typeof organization.slug === 'string' &&
    typeof organization.role === 'string' &&
    organization.role in ORG_ROLE_RANK
  );
}

function pickDefaultOrganizationId(
  organizations: Organization[],
): number | null {
  if (organizations.length === 0) return null;

  const sorted = [...organizations].sort((a, b) => {
    const rankDifference =
      ORG_ROLE_RANK[b.role] - ORG_ROLE_RANK[a.role];

    if (rankDifference !== 0) return rankDifference;

    const aTime = a.joinedAt
      ? new Date(a.joinedAt).getTime()
      : 0;

    const bTime = b.joinedAt
      ? new Date(b.joinedAt).getTime()
      : 0;

    return bTime - aTime;
  });

  return sorted[0].id;
}

function clearStoredAuth(): void {
  if (!isBrowser()) return;

  for (const key of Object.values(STORAGE_KEYS)) {
    localStorage.removeItem(key);
  }
}

export function saveAuth(response: AuthResponse): void {
  if (!isBrowser()) return;

  if (
    !response ||
    typeof response.accessToken !== 'string' ||
    response.accessToken.length === 0 ||
    !isValidUser(response.user)
  ) {
    throw new Error('Invalid authentication response');
  }

  localStorage.setItem(
    STORAGE_KEYS.accessToken,
    response.accessToken,
  );

  saveUser(response.user);

  const organizations = Array.isArray(response.organizations)
    ? response.organizations.filter(isValidOrganization)
    : [];

  saveOrganizations(organizations);

  const currentActiveId = getActiveOrganizationId();

  const currentStillExists =
    currentActiveId !== null &&
    organizations.some((organization) => organization.id === currentActiveId);

  if (organizations.length === 0) {
    clearActiveOrganization();
  } else if (!currentStillExists) {
    const defaultId = pickDefaultOrganizationId(organizations);

    if (defaultId !== null) {
      setActiveOrganization(defaultId);
    }
  }

  dispatchAuthUpdated();
}

export function getAccessToken(): string | null {
  if (!isBrowser()) return null;

  return localStorage.getItem(STORAGE_KEYS.accessToken);
}

export function isAuthenticated(): boolean {
  const token = getAccessToken();
  if (!token) return false;

  const payload = decodeJwtPayload(token);

  if (!payload || typeof payload.exp !== 'number') {
    return false;
  }

  // Small clock-skew allowance.
  return payload.exp > Math.floor(Date.now() / 1000) + 5;
}

export function clearSessionIfExpired(): boolean {
  return isAuthenticated();
}

export function saveUser(user: User): void {
  if (!isBrowser()) return;

  if (!isValidUser(user)) {
    throw new Error('Invalid user data');
  }

  localStorage.setItem(STORAGE_KEYS.user, JSON.stringify(user));
}

export function getUser(): User | null {
  if (!isBrowser()) return null;

  const value = localStorage.getItem(STORAGE_KEYS.user);
  if (!value) return null;

  try {
    const parsed: unknown = JSON.parse(value);

    if (!isValidUser(parsed)) {
      localStorage.removeItem(STORAGE_KEYS.user);
      return null;
    }

    return parsed;
  } catch {
    localStorage.removeItem(STORAGE_KEYS.user);
    return null;
  }
}

export function saveOrganizations(
  organizations: Organization[],
): void {
  if (!isBrowser()) return;

  const validOrganizations = Array.isArray(organizations)
    ? organizations.filter(isValidOrganization)
    : [];

  localStorage.setItem(
    STORAGE_KEYS.organizations,
    JSON.stringify(validOrganizations),
  );

  const activeId = getActiveOrganizationId();

  if (
    activeId !== null &&
    !validOrganizations.some(
      (organization) => organization.id === activeId,
    )
  ) {
    clearActiveOrganization();
  }
}

export function getOrganizations(): Organization[] {
  if (!isBrowser()) return [];

  const value = localStorage.getItem(STORAGE_KEYS.organizations);
  if (!value) return [];

  try {
    const parsed: unknown = JSON.parse(value);

    if (!Array.isArray(parsed)) {
      localStorage.removeItem(STORAGE_KEYS.organizations);
      return [];
    }

    return parsed.filter(isValidOrganization);
  } catch {
    localStorage.removeItem(STORAGE_KEYS.organizations);
    return [];
  }
}
export function hasStoredOrganizations(): boolean {
  if (!isBrowser()) return false;

  const value = localStorage.getItem(STORAGE_KEYS.organizations);

  if (value === null) return false;

  try {
    const parsed: unknown = JSON.parse(value);

    if (!Array.isArray(parsed)) {
      localStorage.removeItem(STORAGE_KEYS.organizations);
      return false;
    }

    return true;
  } catch {
    localStorage.removeItem(STORAGE_KEYS.organizations);
    return false;
  }
}
export function setActiveOrganization(organizationId: number): void {
  if (!isBrowser()) return;

  if (!Number.isSafeInteger(organizationId) || organizationId <= 0) {
    throw new Error('Invalid organization ID');
  }

  const isMember = getOrganizations().some(
    (organization) => organization.id === organizationId,
  );

  if (!isMember) {
    throw new Error('You are not a member of this organization');
  }

  localStorage.setItem(
    STORAGE_KEYS.activeOrganizationId,
    String(organizationId),
  );

  dispatchAuthUpdated();
}

export function clearActiveOrganization(): void {
  if (!isBrowser()) return;

  const hadActiveOrganization =
    localStorage.getItem(STORAGE_KEYS.activeOrganizationId) !== null;

  if (!hadActiveOrganization) return;

  localStorage.removeItem(STORAGE_KEYS.activeOrganizationId);

  dispatchAuthUpdated();
}

export function getActiveOrganizationId(): number | null {
  if (!isBrowser()) return null;

  const value = localStorage.getItem(
    STORAGE_KEYS.activeOrganizationId,
  );

  if (!value) return null;

  const organizationId = Number(value);

  return Number.isSafeInteger(organizationId) && organizationId > 0
    ? organizationId
    : null;
}

export function getActiveOrganization(): Organization | null {
  const activeId = getActiveOrganizationId();

  if (activeId === null) return null;

  return (
    getOrganizations().find(
      (organization) => organization.id === activeId,
    ) ?? null
  );
}

export function getDefaultRoute(
  user: User | null | undefined,
  _organizations: Organization[],
): string {
  if (!user) return '/login';

  return user.role === 'SUPER_ADMIN' ? '/admin' : '/dashboard';
}

export function subscribeToAuthChanges(
  callback: () => void,
): () => void {
  if (!isBrowser()) return () => {};

  const watchedKeys = new Set<string>(
    Object.values(STORAGE_KEYS),
  );

  const storageHandler = (event: StorageEvent) => {
    if (event.key === null || watchedKeys.has(event.key)) {
      callback();
    }
  };

  window.addEventListener('storage', storageHandler);
  window.addEventListener(AUTH_UPDATED_EVENT, callback);

  return () => {
    window.removeEventListener('storage', storageHandler);
    window.removeEventListener(AUTH_UPDATED_EVENT, callback);
  };
}

export function logout(): void {
  if (!isBrowser()) return;

  clearStoredAuth();

  // Separate event lets the API client invalidate pending refreshes.
  window.dispatchEvent(new CustomEvent(AUTH_LOGOUT_EVENT));
  dispatchAuthUpdated();
}

export function getApiErrorMessage(
  error: unknown,
  fallback = 'Something went wrong. Please try again.',
): string {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data as
      | { message?: string | string[] }
      | undefined;

    const message = data?.message;

    if (Array.isArray(message)) {
      return message.join(', ');
    }

    if (typeof message === 'string' && message.trim()) {
      return message;
    }
  }

  if (error instanceof Error && error.message) {
    return error.message;
  }

  return fallback;
}
