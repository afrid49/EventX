
import type { Organization } from './organization';

/* -------------------------------------------------------------------------- */
/* Platform + Organization roles                                             */
/* -------------------------------------------------------------------------- */

export type PlatformRole =
  | 'SUPER_ADMIN'
  | 'PARTICIPANT';

export type OrganizationRole =
  | 'OWNER'
  | 'ADMIN'
  | 'ORGANIZER'
  | 'STAFF'
  | 'PARTICIPANT';

/* -------------------------------------------------------------------------- */
/* User                                                                       */
/* -------------------------------------------------------------------------- */

export interface User {
  id: number;
  name: string;
  email: string;
  role: PlatformRole;
  avatar?: string | null;
}

/* -------------------------------------------------------------------------- */
/* Login response                                                             */
/* -------------------------------------------------------------------------- */

export interface LoginResponse {
  message: string;
  accessToken: string;
  user: User;
  organizations: Organization[];
}

/* -------------------------------------------------------------------------- */
/* Registration response                                                      */
/* -------------------------------------------------------------------------- */

export interface RegisterResponse {
  message: string;
  requiresEmailVerification: true;
  user: User;
  organizations: [];
}

/* -------------------------------------------------------------------------- */
/* Combined auth response                                                     */
/* -------------------------------------------------------------------------- */

export type AuthResponse = LoginResponse;

/* -------------------------------------------------------------------------- */
/* Auth payloads                                                              */
/* -------------------------------------------------------------------------- */

export interface LoginPayload {
  email: string;
  password: string;
}

export interface RegisterPayload {
  name: string;
  email: string;
  password: string;
}
