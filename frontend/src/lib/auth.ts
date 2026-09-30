export type PlatformRole =
  | 'SUPER_ADMIN'
  | 'PARTICIPANT';

export type OrganizationRole =
  | 'OWNER'
  | 'ADMIN'
  | 'ORGANIZER'
  | 'STAFF'
  | 'PARTICIPANT';

export interface User {
  id: number;
  name: string;
  email: string;
  role: PlatformRole;
  avatar?: string | null;
}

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

export interface LoginResponse {
  accessToken: string;
  user: User;
}

const ACCESS_TOKEN_KEY = 'accessToken';
const USER_KEY = 'user';
const ORGANIZATIONS_KEY = 'organizations';
const ACTIVE_ORGANIZATION_KEY = 'activeOrganizationId';

export function saveAuth(
  accessToken: string,
  user: User,
): void {
  if (typeof window === 'undefined') return;

  localStorage.setItem(
    ACCESS_TOKEN_KEY,
    accessToken,
  );

  localStorage.setItem(
    USER_KEY,
    JSON.stringify(user),
  );
}

export function getAccessToken(): string | null {
  if (typeof window === 'undefined') {
    return null;
  }

  return localStorage.getItem(
    ACCESS_TOKEN_KEY,
  );
}

export function saveUser(user: User): void {
  if (typeof window === 'undefined') return;

  localStorage.setItem(
    USER_KEY,
    JSON.stringify(user),
  );
}

export function getUser(): User | null {
  if (typeof window === 'undefined') {
    return null;
  }

  const storedUser =
    localStorage.getItem(USER_KEY);

  if (!storedUser) {
    return null;
  }

  try {
    return JSON.parse(storedUser) as User;
  } catch {
    localStorage.removeItem(USER_KEY);
    return null;
  }
}

export function saveOrganizations(
  organizations: Organization[],
): void {
  if (typeof window === 'undefined') return;

  localStorage.setItem(
    ORGANIZATIONS_KEY,
    JSON.stringify(organizations),
  );
}

export function getOrganizations(): Organization[] {
  if (typeof window === 'undefined') {
    return [];
  }

  const stored =
    localStorage.getItem(ORGANIZATIONS_KEY);

  if (!stored) {
    return [];
  }

  try {
    return JSON.parse(stored) as Organization[];
  } catch {
    localStorage.removeItem(
      ORGANIZATIONS_KEY,
    );

    return [];
  }
}

export function setActiveOrganization(
  organizationId: number,
): void {
  if (typeof window === 'undefined') return;

  localStorage.setItem(
    ACTIVE_ORGANIZATION_KEY,
    String(organizationId),
  );
}

export function getActiveOrganizationId(): number | null {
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

  return Number.isNaN(id) ? null : id;
}

export function getActiveOrganization():
  | Organization
  | null {
  const organizations =
    getOrganizations();

  if (!organizations.length) {
    return null;
  }

  const activeId =
    getActiveOrganizationId();

  return (
    organizations.find(
      (organization) =>
        organization.id === activeId,
    ) ?? organizations[0]
  );
}

export function isAuthenticated(): boolean {
  return Boolean(getAccessToken());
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

export function getDefaultRoute(
  user: User,
  organizations: Organization[],
): string {
  if (user.role === 'SUPER_ADMIN') {
    return '/admin';
  }

  if (isOrganizationMember(organizations)) {
    return '/organizer';
  }

  return '/dashboard';
}

export function logout(): void {
  if (typeof window === 'undefined') return;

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