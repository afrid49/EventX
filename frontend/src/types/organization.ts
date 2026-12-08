
import type { OrganizationRole } from './auth';

/* -------------------------------------------------------------------------- */
/* Shared types                                                               */
/* -------------------------------------------------------------------------- */

export interface OrganizationCounts {
  members: number;
  events: number;
}

export interface OrganizationMembership {
  userId?: number;
  role: OrganizationRole | 'SUPER_ADMIN';
  joinedAt?: string | null;
}

/* -------------------------------------------------------------------------- */
/* Organization                                                               */
/* -------------------------------------------------------------------------- */

export interface OrganizationSummary {
  id: number;
  name: string;
  slug: string;
  description?: string | null;
  logo?: string | null;
  createdAt?: string;
  updatedAt?: string;
  counts?: OrganizationCounts;
}

export interface Organization extends OrganizationSummary {
  role: OrganizationRole;
  joinedAt: string;
  membership?: OrganizationMembership;
}

/* -------------------------------------------------------------------------- */
/* Create / Update                                                            */
/* -------------------------------------------------------------------------- */

export interface CreateOrganizationPayload {
  name: string;
  slug: string;
  description?: string;
  logo?: string;
}

export interface CreateOrganizationResponse {
  message: string;
  organization: OrganizationSummary;
  membership: {
    role: OrganizationRole;
    userId: number;
  };
}

export interface UpdateOrganizationPayload {
  name?: string;
  description?: string;
  logo?: string;
}

export type UpdateOrganizationResponse = OrganizationSummary;

/* -------------------------------------------------------------------------- */
/* Members                                                                     */
/* -------------------------------------------------------------------------- */

export interface OrganizationMemberUser {
  id: number;
  name: string;
  email: string;
  avatar: string | null;
  role?: OrganizationRole | 'SUPER_ADMIN';
  createdAt?: string;
}

export interface OrganizationMemberMembership {
  id: number;
  userId: number;
  organizationId: number;
  role: OrganizationRole;
  joinedAt: string;
  user?: OrganizationMemberUser;
}

export interface OrganizationMember
  extends OrganizationMemberMembership {
  user: OrganizationMemberUser;
}

export type OrganizationMembersResponse =
  OrganizationMember[];

export interface AddOrganizationMemberPayload {
  email: string;
  role: OrganizationRole;
}

export interface AddOrganizationMemberResponse {
  message: string;
  membership: OrganizationMemberMembership;
}

export interface UpdateOrganizationMemberPayload {
  role: OrganizationRole;
}

export interface UpdateOrganizationMemberResponse {
  message: string;
  membership: OrganizationMemberMembership;
}

/* -------------------------------------------------------------------------- */
/* Ownership transfer                                                         */
/* -------------------------------------------------------------------------- */

export interface TransferOwnershipResponse {
  message: string;
  previousOwner: {
    userId: number;
    role: 'ADMIN';
  };
  newOwner: {
    userId: number;
    role: 'OWNER';
    user: {
      id: number;
      name: string;
      email: string;
      avatar: string | null;
    };
  };
}

/* -------------------------------------------------------------------------- */
/* Delete                                                                      */
/* -------------------------------------------------------------------------- */

export interface RemoveOrganizationMemberResponse {
  message: string;
}

export interface DeleteOrganizationResponse {
  message: string;
}

/* -------------------------------------------------------------------------- */
/* List / Details                                                              */
/* -------------------------------------------------------------------------- */

export type MyOrganizationsResponse = Organization[];

export interface OrganizationDetailsResponse
  extends OrganizationSummary {
  membership: OrganizationMembership;
}

/* -------------------------------------------------------------------------- */
/* Re-exports                                                                  */
/* -------------------------------------------------------------------------- */

export type { OrganizationRole };
