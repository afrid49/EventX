
import api from '@/lib/api';

import type {
  AddOrganizationMemberPayload,
  AddOrganizationMemberResponse,
  MyOrganizationsResponse,
  OrganizationDetailsResponse,
  OrganizationMembersResponse,
  RemoveOrganizationMemberResponse,
  UpdateOrganizationMemberPayload,
  UpdateOrganizationMemberResponse,
} from '@/types/organization';

function validateId(value: number, name: string): void {
  if (!Number.isSafeInteger(value) || value <= 0) {
    throw new Error(`${name} must be a positive safe integer`);
  }
}

/* -------------------------------------------------------------------------- */
/* Organization CRUD                                                          */
/* -------------------------------------------------------------------------- */

export async function getMyOrganizations(): Promise<MyOrganizationsResponse> {
  const { data } = await api.get<MyOrganizationsResponse>(
    '/organizations/my',
  );

  return data;
}

export async function getOrganization(
  organizationId: number,
): Promise<OrganizationDetailsResponse> {
  validateId(organizationId, 'Organization ID');

  const { data } = await api.get<OrganizationDetailsResponse>(
    `/organizations/${organizationId}`,
  );

  return data;
}

/* -------------------------------------------------------------------------- */
/* Members                                                                    */
/* -------------------------------------------------------------------------- */

export async function getOrganizationMembers(
  organizationId: number,
): Promise<OrganizationMembersResponse> {
  validateId(organizationId, 'Organization ID');

  const { data } = await api.get<OrganizationMembersResponse>(
    `/organizations/${organizationId}/members`,
  );

  return data;
}

export async function addOrganizationMember(
  organizationId: number,
  payload: AddOrganizationMemberPayload,
): Promise<AddOrganizationMemberResponse> {
  validateId(organizationId, 'Organization ID');

  const { data } = await api.post<AddOrganizationMemberResponse>(
    `/organizations/${organizationId}/members`,
    payload,
  );

  return data;
}

export async function updateOrganizationMemberRole(
  organizationId: number,
  memberUserId: number,
  payload: UpdateOrganizationMemberPayload,
): Promise<UpdateOrganizationMemberResponse> {
  validateId(organizationId, 'Organization ID');
  validateId(memberUserId, 'Member user ID');

  const { data } = await api.patch<UpdateOrganizationMemberResponse>(
    `/organizations/${organizationId}/members/${memberUserId}`,
    payload,
  );

  return data;
}

export async function removeOrganizationMember(
  organizationId: number,
  memberUserId: number,
): Promise<RemoveOrganizationMemberResponse> {
  validateId(organizationId, 'Organization ID');
  validateId(memberUserId, 'Member user ID');

  const { data } = await api.delete<RemoveOrganizationMemberResponse>(
    `/organizations/${organizationId}/members/${memberUserId}`,
  );

  return data;
}

/* -------------------------------------------------------------------------- */
/* Ownership                                                                  */
/* -------------------------------------------------------------------------- */

export async function transferOrganizationOwnership(
  organizationId: number,
  newOwnerUserId: number,
): Promise<void> {
  validateId(organizationId, 'Organization ID');
  validateId(newOwnerUserId, 'New owner user ID');

  await api.patch(
    `/organizations/${organizationId}/ownership/${newOwnerUserId}`,
  );
}
