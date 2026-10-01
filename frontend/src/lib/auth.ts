'use client';

import { z } from 'zod';

/* ============================================================
   PLATFORM ROLES
   ============================================================ */

export type PlatformRole =
  | 'SUPER_ADMIN'
  | 'PARTICIPANT';

/* ============================================================
   ORGANIZATION ROLES
   ============================================================ */

export type OrganizationRole =
  | 'OWNER'
  | 'ADMIN'
  | 'ORGANIZER'
  | 'STAFF'
  | 'PARTICIPANT';

/* ============================================================
   USER
   ============================================================ */

export interface User {
  id: number;
  name: string;
  email: string;
  role: PlatformRole;
  avatar?: string | null;
}

/* ============================================================
   ORGANIZATION
   ============================================================ */

export interface Organization {
  id: number;
  name: string;
  slug: string;

  description?: string | null;
  logo?: string | null;

  role: OrganizationRole;

  createdAt?: string;
  updatedAt?: string;
  joinedAt?: string;

  counts?: {
    members: number;
    events: number;
  };
}

/* ============================================================
   AUTH RESPONSE
   ============================================================ */

export interface AuthResponse {
  message?: string;

  accessToken: string;

  user: User;

  organizations: Organization[];
}

/*
 * LoginResponse is kept as a separate type because the
 * login page imports it directly.
 *
 * The backend login response follows the same structure
 * as the authentication response.
 */

export interface LoginResponse {
  message?: string;

  accessToken: string;

  user: User;

  organizations: Organization[];
}

/* ============================================================
   REGISTER VALIDATION
   ============================================================ */

export const registerSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, 'Name must be at least 2 characters.')
      .max(100, 'Name is too long.'),

    email: z
      .string()
      .trim()
      .email('Please enter a valid email address.'),

    password: z
      .string()
      .min(
        6,
        'Password must be at least 6 characters.',
      )
      .max(
        100,
        'Password is too long.',
      ),

    confirmPassword: z
      .string()
      .min(
        1,
        'Please confirm your password.',
      ),
  })
  .refine(
    (data) =>
      data.password === data.confirmPassword,
    {
      message: 'Passwords do not match.',
      path: ['confirmPassword'],
    },
  );

/* ============================================================
   STORAGE KEYS
   ============================================================ */

const ACCESS_TOKEN_KEY = 'accessToken';
const USER_KEY = 'user';
const ORGANIZATIONS_KEY = 'organizations';
const ACTIVE_ORGANIZATION_KEY =
  'activeOrganizationId';

/* ============================================================
   SAVE AUTH
   ============================================================ */

/*
 * Supports:
 *
 * saveAuth(response.data)
 *
 * from the registration page.
 */

export function saveAuth(
  response: AuthResponse,
): void {
  if (typeof window === 'undefined') {
    return;
  }

  localStorage.setItem(
    ACCESS_TOKEN_KEY,
    response.accessToken,
  );

  localStorage.setItem(
    USER_KEY,
    JSON.stringify(response.user),
  );

  saveOrganizations(
    response.organizations ?? [],
  );

  /*
   * Automatically select the first organization
   * if one exists and no active organization exists.
   */
  if (
    response.organizations &&
    response.organizations.length > 0
  ) {
    const existingActive =
      getActiveOrganizationId();

    const activeStillExists =
      existingActive !== null &&
      response.organizations.some(
        (organization) =>
          organization.id === existingActive,
      );

    if (!activeStillExists) {
      setActiveOrganization(
        response.organizations[0].id,
      );
    }
  }
}

/* ============================================================
   TOKEN
   ============================================================ */

export function getAccessToken():
  | string
  | null {
  if (typeof window === 'undefined') {
    return null;
  }

  return localStorage.getItem(
    ACCESS_TOKEN_KEY,
  );
}

/* ============================================================
   USER
   ============================================================ */

export function saveUser(
  user: User,
): void {
  if (typeof window === 'undefined') {
    return;
  }

  localStorage.setItem(
    USER_KEY,
    JSON.stringify(user),
  );
}

export function getUser():
  | User
  | null {
  if (typeof window === 'undefined') {
    return null;
  }

  const storedUser =
    localStorage.getItem(USER_KEY);

  if (!storedUser) {
    return null;
  }

  try {
    return JSON.parse(
      storedUser,
    ) as User;
  } catch {
    localStorage.removeItem(USER_KEY);

    return null;
  }
}

/* ============================================================
   ORGANIZATIONS
   ============================================================ */

export function saveOrganizations(
  organizations: Organization[],
): void {
  if (typeof window === 'undefined') {
    return;
  }

  localStorage.setItem(
    ORGANIZATIONS_KEY,
    JSON.stringify(organizations),
  );
}

export function getOrganizations():
  Organization[] {
  if (typeof window === 'undefined') {
    return [];
  }

  const stored =
    localStorage.getItem(
      ORGANIZATIONS_KEY,
    );

  if (!stored) {
    return [];
  }

  try {
    const organizations =
      JSON.parse(stored);

    if (!Array.isArray(organizations)) {
      return [];
    }

    return organizations as Organization[];
  } catch {
    localStorage.removeItem(
      ORGANIZATIONS_KEY,
    );

    return [];
  }
}

/* ============================================================
   ACTIVE ORGANIZATION
   ============================================================ */

export function setActiveOrganization(
  organizationId: number,
): void {
  if (typeof window === 'undefined') {
    return;
  }

  localStorage.setItem(
    ACTIVE_ORGANIZATION_KEY,
    String(organizationId),
  );
}

export function getActiveOrganizationId():
  | number
  | null {
  if (typeof window === 'undefined') {
    return null;
  }

  const value =
    localStorage.getItem(
      ACTIVE_ORGANIZATION_KEY,
    );

  if (!value) {
    return null;
  }

  const id = Number(value);

  return Number.isNaN(id)
    ? null
    : id;
}

export function getActiveOrganization():
  | Organization
  | null {
  const organizations =
    getOrganizations();

  if (organizations.length === 0) {
    return null;
  }

  const activeId =
    getActiveOrganizationId();

  return (
    organizations.find(
      (organization) =>
        organization.id === activeId,
    ) ??
    organizations[0]
  );
}

/* ============================================================
   ROLE HELPERS
   ============================================================ */

export function isSuperAdmin(
  user: User | null,
): boolean {
  return user?.role === 'SUPER_ADMIN';
}

export function isOrganizationMember(
  organizations: Organization[],
): boolean {
  return organizations.some(
    (organization) =>
      organization.role === 'OWNER' ||
      organization.role === 'ADMIN' ||
      organization.role === 'ORGANIZER' ||
      organization.role === 'STAFF',
  );
}

export function canManageOrganization(
  organization:
    | Organization
    | null,
): boolean {
  if (!organization) {
    return false;
  }

  return (
    organization.role === 'OWNER' ||
    organization.role === 'ADMIN' ||
    organization.role === 'ORGANIZER'
  );
}

export function canManageMembers(
  organization:
    | Organization
    | null,
): boolean {
  if (!organization) {
    return false;
  }

  return (
    organization.role === 'OWNER' ||
    organization.role === 'ADMIN'
  );
}

export function canManageSettings(
  organization:
    | Organization
    | null,
): boolean {
  if (!organization) {
    return false;
  }

  return (
    organization.role === 'OWNER' ||
    organization.role === 'ADMIN'
  );
}

export function canManageEvents(
  organization:
    | Organization
    | null,
): boolean {
  if (!organization) {
    return false;
  }

  return (
    organization.role === 'OWNER' ||
    organization.role === 'ADMIN' ||
    organization.role === 'ORGANIZER'
  );
}

export function canManageAttendance(
  organization:
    | Organization
    | null,
): boolean {
  if (!organization) {
    return false;
  }

  return (
    organization.role === 'OWNER' ||
    organization.role === 'ADMIN' ||
    organization.role === 'ORGANIZER' ||
    organization.role === 'STAFF'
  );
}

/* ============================================================
   DEFAULT ROUTE
   ============================================================ */

export function getDefaultRoute(
  user: User,
  organizations: Organization[],
): string {
  /*
   * Platform-level SUPER_ADMIN.
   */
  if (user.role === 'SUPER_ADMIN') {
    return '/admin';
  }

  /*
   * Organization-level management access.
   */
  if (
    isOrganizationMember(
      organizations,
    )
  ) {
    return '/organizer';
  }

  /*
   * Normal participant.
   */
  return '/dashboard';
}

/* ============================================================
   AUTHENTICATION
   ============================================================ */

export function isAuthenticated():
  boolean {
  return Boolean(
    getAccessToken(),
  );
}

/* ============================================================
   LOGOUT
   ============================================================ */

export function logout(): void {
  if (typeof window === 'undefined') {
    return;
  }

  localStorage.removeItem(
    ACCESS_TOKEN_KEY,
  );

  localStorage.removeItem(
    USER_KEY,
  );

  localStorage.removeItem(
    ORGANIZATIONS_KEY,
  );

  localStorage.removeItem(
    ACTIVE_ORGANIZATION_KEY,
  );
}