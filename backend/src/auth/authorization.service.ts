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
  constructor(
    private readonly prisma: PrismaService,
  ) {}

  // ============================================
  // GET ORGANIZATION MEMBERSHIP
  // ============================================

  async getOrganizationMembership(
    userId: number,
    organizationId: number,
  ) {
    const membership =
      await this.prisma.organizationMember.findUnique({
        where: {
          userId_organizationId: {
            userId,
            organizationId,
          },
        },
      });

    if (!membership) {
      throw new ForbiddenException(
        'You are not a member of this organization',
      );
    }

    return membership;
  }

  // ============================================
  // REQUIRE ORGANIZATION ROLE
  // ============================================

  async requireOrganizationRole(
    userId: number,
    userRole: UserRole,
    organizationId: number,
    allowedRoles: OrganizationRole[],
  ) {
    if (
      userRole === UserRole.SUPER_ADMIN
    ) {
      return null;
    }

    const membership =
      await this.getOrganizationMembership(
        userId,
        organizationId,
      );

    if (
      !allowedRoles.includes(
        membership.role,
      )
    ) {
      throw new ForbiddenException(
        'You do not have permission in this organization',
      );
    }

    return membership;
  }

  // ============================================
  // GET EVENT WITH ORGANIZATION
  // ============================================

  async getEventWithOrganization(
    eventId: number,
  ) {
    const event =
      await this.prisma.event.findUnique({
        where: {
          id: eventId,
        },

        select: {
          id: true,

          title: true,
          description: true,
          location: true,
          image: true,

          status: true,

          startDate: true,
          endDate: true,

          organizationId: true,
          organizerId: true,
        },
      });

    if (!event) {
      throw new NotFoundException(
        'Event not found',
      );
    }

    return event;
  }

  // ============================================
  // CHECK EVENT MANAGEMENT PERMISSION
  // ============================================

  async canManageEvent(
    eventId: number,
    userId: number,
    userRole: UserRole,
  ): Promise<boolean> {
    if (
      userRole === UserRole.SUPER_ADMIN
    ) {
      return true;
    }

    const event =
      await this.getEventWithOrganization(
        eventId,
      );

    const membership =
      await this.getOrganizationMembership(
        userId,
        event.organizationId,
      );

    if (
      membership.role ===
        OrganizationRole.OWNER ||
      membership.role ===
        OrganizationRole.ADMIN
    ) {
      return true;
    }

    if (
      membership.role ===
        OrganizationRole.ORGANIZER
    ) {
      return event.organizerId === userId;
    }

    return false;
  }

  // ============================================
  // REQUIRE EVENT MANAGEMENT
  // ============================================

  async requireEventManagement(
    eventId: number,
    userId: number,
    userRole: UserRole,
  ) {
    const event =
      await this.getEventWithOrganization(
        eventId,
      );

    if (
      userRole === UserRole.SUPER_ADMIN
    ) {
      return event;
    }

    const membership =
      await this.getOrganizationMembership(
        userId,
        event.organizationId,
      );

    const allowed =
      membership.role ===
        OrganizationRole.OWNER ||
      membership.role ===
        OrganizationRole.ADMIN ||
      (membership.role ===
        OrganizationRole.ORGANIZER &&
        event.organizerId === userId);

    if (!allowed) {
      throw new ForbiddenException(
        'You do not have permission to manage this event',
      );
    }

    return event;
  }

  // ============================================
  // REQUIRE EVENT STAFF ACCESS
  // ============================================

  async requireEventStaffAccess(
    eventId: number,
    userId: number,
    userRole: UserRole,
  ) {
    const event =
      await this.getEventWithOrganization(
        eventId,
      );

    if (
      userRole === UserRole.SUPER_ADMIN
    ) {
      return event;
    }

    const membership =
      await this.getOrganizationMembership(
        userId,
        event.organizationId,
      );

    const allowed =
      membership.role ===
        OrganizationRole.OWNER ||
      membership.role ===
        OrganizationRole.ADMIN ||
      membership.role ===
        OrganizationRole.STAFF ||
      (membership.role ===
        OrganizationRole.ORGANIZER &&
        event.organizerId === userId);

    if (!allowed) {
      throw new ForbiddenException(
        'You do not have permission to manage this event',
      );
    }

    return event;
  }
}