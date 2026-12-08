
import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import {
  OrganizationRole,
  UserRole,
} from '../generated/prisma/enums.js';

import { PrismaService } from '../prisma/prisma.service.js';

@Injectable()
export class AuthorizationService {
  constructor(private readonly prisma: PrismaService) {}

  async getOrganizationMembership(
  userId: number,
  organizationId: number,
) {
  const membership = await this.prisma.organizationMember.findFirst({
    where: {
      userId,
      organizationId,
      user: {
        is: {
          deletedAt: null,
        },
      },
      organization: {
        is: {
          deletedAt: null,
        },
      },
    },
  });

  if (!membership) {
    throw new ForbiddenException(
      'You do not have access to this organization',
    );
  }

  return membership;
}

 async requireOrganizationRole(
  userId: number,
  userRole: UserRole,
  organizationId: number,
  allowedRoles: OrganizationRole[],
) {
  const organization = await this.prisma.organization.findFirst({
    where: {
      id: organizationId,
      deletedAt: null,
    },
    select: {
      id: true,
    },
  });

  if (!organization) {
    throw new NotFoundException('Organization not found');
  }

  if (userRole === UserRole.SUPER_ADMIN) {
    return null;
  }

  const membership = await this.getOrganizationMembership(
    userId,
    organizationId,
  );

  if (!allowedRoles.includes(membership.role)) {
    throw new ForbiddenException(
      'You do not have permission in this organization',
    );
  }

  return membership;
}

  async getEventWithOrganization(eventId: number) {
    const event = await this.prisma.event.findFirst({
      where: {
  id: eventId,
  deletedAt: null,
  organization: {
    is: {
      deletedAt: null,
    },
  },
},
      select: {
        id: true,
        title: true,
        description: true,
        location: true,
        image: true,
        imagePublicId: true,
        status: true,
        visibility: true,
        capacity: true,
        cancelledAt: true,
        cancelledByUserId: true,
        cancellationReason: true,
        startDate: true,
        endDate: true,
        organizationId: true,
        organizerId: true,
      },
    });

    if (!event) {
      throw new NotFoundException('Event not found');
    }

    return event;
  }

  private async requireEventRole(
    eventId: number,
    userId: number,
    userRole: UserRole,
    allowedRoles: OrganizationRole[],
    requireAssignment = false,
  ) {
    const event = await this.getEventWithOrganization(eventId);

    if (userRole === UserRole.SUPER_ADMIN) {
      return event;
    }

    const membership = await this.getOrganizationMembership(
      userId,
      event.organizationId,
    );

    const hasAllowedRole = allowedRoles.includes(membership.role);

    if (!hasAllowedRole) {
      throw new ForbiddenException(
        'You do not have permission to access this event',
      );
    }

    if (
      requireAssignment &&
      membership.role === OrganizationRole.ORGANIZER &&
      event.organizerId !== userId
    ) {
      throw new ForbiddenException(
        'You can only access events assigned to you',
      );
    }

    return event;
  }

  async canManageEvent(
    eventId: number,
    userId: number,
    userRole: UserRole,
  ): Promise<boolean> {
    try {
      await this.requireEventRole(
        eventId,
        userId,
        userRole,
        [
          OrganizationRole.OWNER,
          OrganizationRole.ADMIN,
          OrganizationRole.ORGANIZER,
        ],
        true,
      );

      return true;
    } catch (error) {
      if (error instanceof ForbiddenException) {
        return false;
      }

      throw error;
    }
  }

  async requireEventManagement(
    eventId: number,
    userId: number,
    userRole: UserRole,
  ) {
    return this.requireEventRole(
      eventId,
      userId,
      userRole,
      [
        OrganizationRole.OWNER,
        OrganizationRole.ADMIN,
        OrganizationRole.ORGANIZER,
      ],
      true,
    );
  }

  async requireEventStaffAccess(
    eventId: number,
    userId: number,
    userRole: UserRole,
  ) {
    return this.requireEventRole(
      eventId,
      userId,
      userRole,
      [
        OrganizationRole.OWNER,
        OrganizationRole.ADMIN,
        OrganizationRole.ORGANIZER,
        OrganizationRole.STAFF,
      ],
      true,
    );
  }
}
