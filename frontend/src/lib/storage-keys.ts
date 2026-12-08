
export const STORAGE_KEYS = {
  accessToken: 'accessToken',
  user: 'user',
  organizations: 'organizations',
  activeOrganizationId: 'activeOrganizationId',
} as const;

export type StorageKey =
  (typeof STORAGE_KEYS)[keyof typeof STORAGE_KEYS];
  