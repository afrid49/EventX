
import type {
  PlatformRole,
  OrganizationRole,
  User,
} from '@/types/auth';

import type { Organization } from '@/types/organization';

/* -------------------------------------------------------------------------- */
/* Organization role checks                                                   */
/* -------------------------------------------------------------------------- */

export function isOwner(organization: Organization | null): boolean {
  return organization?.role === 'OWNER';
}

export function isAdmin(organization: Organization | null): boolean {
  return organization?.role === 'ADMIN';
}

export function isOrganizer(organization: Organization | null): boolean {
  return organization?.role === 'ORGANIZER';
}

export function isStaff(organization: Organization | null): boolean {
  return organization?.role === 'STAFF';
}

export function isOrganizationParticipant(
  organization: Organization | null,
): boolean {
  return organization?.role === 'PARTICIPANT';
}

/* -------------------------------------------------------------------------- */
/* Shared permission predicates                                                */
/* -------------------------------------------------------------------------- */

function isOwnerOrAdmin(
  organization: Organization | null,
): boolean {
  return (
    organization?.role === 'OWNER' ||
    organization?.role === 'ADMIN'
  );
}

function isEventManagerRole(
  organization: Organization | null,
): boolean {
  return (
    organization?.role === 'OWNER' ||
    organization?.role === 'ADMIN' ||
    organization?.role === 'ORGANIZER'
  );
}

function isEventStaffRole(
  organization: Organization | null,
): boolean {
  return (
    organization?.role === 'OWNER' ||
    organization?.role === 'ADMIN' ||
    organization?.role === 'ORGANIZER' ||
    organization?.role === 'STAFF'
  );
}

function organizerOwnsEvent(
  organization: Organization | null,
  eventOrganizerId?: number | null,
  currentUserId?: number | null,
): boolean {
  return (
    organization?.role === 'ORGANIZER' &&
    Number.isSafeInteger(eventOrganizerId) &&
    Number.isSafeInteger(currentUserId) &&
    eventOrganizerId! > 0 &&
    currentUserId! > 0 &&
    eventOrganizerId === currentUserId
  );
}

function canManageOwnedEvent(
  organization: Organization | null,
  eventOrganizerId?: number | null,
  currentUserId?: number | null,
): boolean {
  if (!organization) return false;

  if (isOwnerOrAdmin(organization)) return true;

  return organizerOwnsEvent(
    organization,
    eventOrganizerId,
    currentUserId,
  );
}

/* -------------------------------------------------------------------------- */
/* Organization management                                                     */
/* -------------------------------------------------------------------------- */

export function canManageOrganization(
  organization: Organization | null,
): boolean {
  return isOwnerOrAdmin(organization);
}

export function canManageMembers(
  organization: Organization | null,
): boolean {
  return isOwnerOrAdmin(organization);
}

export function canManageSettings(
  organization: Organization | null,
): boolean {
  return isOwnerOrAdmin(organization);
}

/* -------------------------------------------------------------------------- */
/* Event management                                                            */
/* -------------------------------------------------------------------------- */

/**
 * Determines whether the user can access the event-management area.
 *
 * OWNER / ADMIN: organization-wide event management.
 * ORGANIZER: event-management access, restricted to their own events.
 *
 * Always use canManageEvent() for individual event authorization.
 */
export function canManageEvents(
  organization: Organization | null,
): boolean {
  return isEventManagerRole(organization);
}

export function canCreateEvents(
  organization: Organization | null,
): boolean {
  return isEventManagerRole(organization);
}

export function canManageEvent(
  organization: Organization | null,
  eventOrganizerId?: number | null,
  currentUserId?: number | null,
): boolean {
  return canManageOwnedEvent(
    organization,
    eventOrganizerId,
    currentUserId,
  );
}

/* -------------------------------------------------------------------------- */
/* Registrations                                                               */
/* -------------------------------------------------------------------------- */

export function canManageRegistrations(
  organization: Organization | null,
): boolean {
  return isEventStaffRole(organization);
}

/* -------------------------------------------------------------------------- */
/* Attendance and check-in                                                     */
/* -------------------------------------------------------------------------- */

export function canManageAttendance(
  organization: Organization | null,
): boolean {
  return isEventStaffRole(organization);
}

export function canManageEventAttendance(
  organization: Organization | null,
  eventOrganizerId?: number | null,
  currentUserId?: number | null,
): boolean {
  if (!organization) return false;

  if (
    organization.role === 'OWNER' ||
    organization.role === 'ADMIN' ||
    organization.role === 'STAFF'
  ) {
    return true;
  }

  return organizerOwnsEvent(
    organization,
    eventOrganizerId,
    currentUserId,
  );
}

/* -------------------------------------------------------------------------- */
/* Feedback                                                                    */
/* -------------------------------------------------------------------------- */

export function canManageFeedback(
  organization: Organization | null,
): boolean {
  return isEventManagerRole(organization);
}

export function canManageEventFeedback(
  organization: Organization | null,
  eventOrganizerId?: number | null,
  currentUserId?: number | null,
): boolean {
  return canManageOwnedEvent(
    organization,
    eventOrganizerId,
    currentUserId,
  );
}

/* -------------------------------------------------------------------------- */
/* Certificates                                                                */
/* -------------------------------------------------------------------------- */

export function canManageCertificates(
  organization: Organization | null,
): boolean {
  return isEventManagerRole(organization);
}

export function canManageEventCertificates(
  organization: Organization | null,
  eventOrganizerId?: number | null,
  currentUserId?: number | null,
): boolean {
  return canManageOwnedEvent(
    organization,
    eventOrganizerId,
    currentUserId,
  );
}

/* -------------------------------------------------------------------------- */
/* Platform administration                                                     */
/* -------------------------------------------------------------------------- */

export function canAccessAdmin(user: User | null): boolean {
  return user?.role === 'SUPER_ADMIN';
}

/* -------------------------------------------------------------------------- */
/* Organizer dashboard                                                         */
/* -------------------------------------------------------------------------- */

export function canAccessOrganizerDashboard(
  organization: Organization | null,
): boolean {
  return isEventStaffRole(organization);
}

/* -------------------------------------------------------------------------- */
/* Role labels                                                                 */
/* -------------------------------------------------------------------------- */

const ORGANIZATION_ROLE_LABELS: Record<OrganizationRole, string> = {
  OWNER: 'Owner',
  ADMIN: 'Admin',
  ORGANIZER: 'Organizer',
  STAFF: 'Staff',
  PARTICIPANT: 'Participant',
};

export function getRoleLabel(role: OrganizationRole): string {
  return ORGANIZATION_ROLE_LABELS[role];
}

const PLATFORM_ROLE_LABELS: Record<PlatformRole, string> = {
  SUPER_ADMIN: 'Super Admin',
  PARTICIPANT: 'Participant',
};

export function getPlatformRoleLabel(role: PlatformRole): string {
  return PLATFORM_ROLE_LABELS[role];
}
