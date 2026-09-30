import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import {
  EventStatus,
  OrganizationRole,
  RegistrationStatus,
  UserRole,
} from '../generated/prisma/enums.js';

import { PrismaService } from '../prisma/prisma.service.js';

import { AuthorizationService } from '../auth/authorization.service.js';

import { CreateEventDto } from './dto/create-event.dto.js';
import { UpdateEventDto } from './dto/update-event.dto.js';

@Injectable()
export class EventsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly authorization: AuthorizationService,
  ) {}

  // ============================================
  // CREATE EVENT
  // ============================================

  async create(
    createEventDto: CreateEventDto,
    userId: number,
    userRole: UserRole,
  ) {
    const title = createEventDto.title.trim();

    const description =
      createEventDto.description.trim();

    const startDate =
      new Date(createEventDto.startDate);

    const endDate =
      new Date(createEventDto.endDate);

    // ==========================================
    // VALIDATE BASIC DATA
    // ==========================================

    if (!title) {
      throw new BadRequestException(
        'Event title cannot be empty',
      );
    }

    if (!description) {
      throw new BadRequestException(
        'Event description cannot be empty',
      );
    }

    if (
      Number.isNaN(startDate.getTime()) ||
      Number.isNaN(endDate.getTime())
    ) {
      throw new BadRequestException(
        'Invalid event date',
      );
    }

    if (endDate <= startDate) {
      throw new BadRequestException(
        'End date must be after start date',
      );
    }

    if (startDate <= new Date()) {
      throw new BadRequestException(
        'Event start date must be in the future',
      );
    }

    // ==========================================
    // VERIFY ORGANIZATION EXISTS
    // ==========================================

    const organization =
      await this.prisma.organization.findUnique({
        where: {
          id: createEventDto.organizationId,
        },

        select: {
          id: true,
        },
      });

    if (!organization) {
      throw new NotFoundException(
        'Organization not found',
      );
    }

    // ==========================================
    // VERIFY ORGANIZATION PERMISSION
    // ==========================================

    if (
      userRole !== UserRole.SUPER_ADMIN
    ) {
      await this.authorization.requireOrganizationRole(
        userId,
        userRole,
        createEventDto.organizationId,
        [
          OrganizationRole.OWNER,
          OrganizationRole.ADMIN,
          OrganizationRole.ORGANIZER,
        ],
      );
    }

    // ==========================================
    // CREATE EVENT
    // ==========================================

    return this.prisma.event.create({
      data: {
        title,
        description,

        location:
          createEventDto.location?.trim() ||
          null,

        image:
          createEventDto.image?.trim() ||
          null,

        startDate,
        endDate,

        organizationId:
          createEventDto.organizationId,

        organizerId: userId,

        status: EventStatus.DRAFT,
      },

      include: {
        organization: {
          select: {
            id: true,
            name: true,
            slug: true,
          },
        },

        organizer: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
    });
  }

  // ============================================
  // GET ALL PUBLIC EVENTS
  // ============================================

  async findAll() {
    return this.prisma.event.findMany({
      where: {
        status: {
          in: [
            EventStatus.PUBLISHED,
            EventStatus.ONGOING,
          ],
        },
      },

      include: {
        organization: {
          select: {
            id: true,
            name: true,
            slug: true,
            logo: true,
          },
        },

        organizer: {
          select: {
            id: true,
            name: true,
          },
        },

        _count: {
          select: {
            registrations: {
              where: {
                status: {
                  not:
                    RegistrationStatus.CANCELLED,
                },
              },
            },
          },
        },
      },

      orderBy: {
        startDate: 'asc',
      },
    });
  }

  // ============================================
  // GET SINGLE PUBLIC EVENT
  // ============================================

  async findOne(eventId: number) {
    const event =
      await this.prisma.event.findUnique({
        where: {
          id: eventId,
        },

        include: {
          organization: {
            select: {
              id: true,
              name: true,
              slug: true,
              description: true,
              logo: true,
            },
          },

          organizer: {
            select: {
              id: true,
              name: true,
              email: true,
            },
          },

          _count: {
            select: {
              registrations: {
                where: {
                  status: {
                    not:
                      RegistrationStatus.CANCELLED,
                  },
                },
              },
            },
          },
        },
      });

    if (!event) {
      throw new NotFoundException(
        'Event not found',
      );
    }

    // ==========================================
    // ONLY ACTIVE PUBLIC EVENTS
    // ==========================================

    if (
      event.status !== EventStatus.PUBLISHED &&
      event.status !== EventStatus.ONGOING
    ) {
      throw new NotFoundException(
        'Event not found',
      );
    }

    return event;
  }

  // ============================================
  // UPDATE EVENT
  // ============================================

  async update(
    eventId: number,
    dto: UpdateEventDto,
    userId: number,
    userRole: UserRole,
  ) {
    const event =
      await this.authorization.requireEventManagement(
        eventId,
        userId,
        userRole,
      );

    // ==========================================
    // CHECK EVENT STATUS
    // ==========================================

    if (
      event.status === EventStatus.CANCELLED
    ) {
      throw new BadRequestException(
        'Cancelled events cannot be updated',
      );
    }

    if (
      event.status === EventStatus.ONGOING
    ) {
      throw new BadRequestException(
        'Ongoing events cannot be updated',
      );
    }

    if (
      event.status === EventStatus.COMPLETED
    ) {
      throw new BadRequestException(
        'Completed events cannot be updated',
      );
    }

    // ==========================================
    // PREPARE UPDATED VALUES
    // ==========================================

    const title =
      dto.title !== undefined
        ? dto.title.trim()
        : event.title;

    const description =
      dto.description !== undefined
        ? dto.description.trim()
        : event.description;

    const startDate =
      dto.startDate !== undefined
        ? new Date(dto.startDate)
        : event.startDate;

    const endDate =
      dto.endDate !== undefined
        ? new Date(dto.endDate)
        : event.endDate;

    // ==========================================
    // VALIDATE VALUES
    // ==========================================

    if (!title) {
      throw new BadRequestException(
        'Event title cannot be empty',
      );
    }

    if (!description) {
      throw new BadRequestException(
        'Event description cannot be empty',
      );
    }

    if (
      Number.isNaN(startDate.getTime()) ||
      Number.isNaN(endDate.getTime())
    ) {
      throw new BadRequestException(
        'Invalid event date',
      );
    }

    if (endDate <= startDate) {
      throw new BadRequestException(
        'End date must be after start date',
      );
    }

    // ==========================================
    // CHECK IF DATES CHANGED
    // ==========================================

    const datesChanged =
      startDate.getTime() !==
        event.startDate.getTime() ||
      endDate.getTime() !==
        event.endDate.getTime();

    // ==========================================
    // DRAFT EVENT DATE RULE
    // ==========================================

    if (
      event.status === EventStatus.DRAFT &&
      startDate <= new Date()
    ) {
      throw new BadRequestException(
        'Event start date must be in the future',
      );
    }

    // ==========================================
    // PUBLISHED EVENT DATE RULE
    // ==========================================

    if (
      datesChanged &&
      event.status === EventStatus.PUBLISHED
    ) {
      const registrationCount =
        await this.prisma.registration.count({
          where: {
            eventId,

            status: {
              not:
                RegistrationStatus.CANCELLED,
            },
          },
        });

      if (registrationCount > 0) {
        throw new BadRequestException(
          'Event dates cannot be changed after participants have registered',
        );
      }

      if (startDate <= new Date()) {
        throw new BadRequestException(
          'Published event start date must be in the future',
        );
      }
    }

    // ==========================================
    // UPDATE EVENT
    // ==========================================

    return this.prisma.event.update({
      where: {
        id: eventId,
      },

      data: {
        title,
        description,

        location:
          dto.location !== undefined
            ? dto.location.trim() || null
            : event.location,

        image:
          dto.image !== undefined
            ? dto.image.trim() || null
            : event.image,

        startDate,
        endDate,
      },

      include: {
        organization: {
          select: {
            id: true,
            name: true,
            slug: true,
          },
        },

        organizer: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
    });
  }

  // ============================================
  // PUBLISH EVENT
  // ============================================

  async publish(
    eventId: number,
    userId: number,
    userRole: UserRole,
  ) {
    const event =
      await this.authorization.requireEventManagement(
        eventId,
        userId,
        userRole,
      );

    // ==========================================
    // ONLY DRAFT CAN BE PUBLISHED
    // ==========================================

    if (
      event.status !== EventStatus.DRAFT
    ) {
      throw new BadRequestException(
        `Event cannot be published because its current status is ${event.status}`,
      );
    }

    const now = new Date();

    if (event.startDate <= now) {
      throw new BadRequestException(
        'An event that has already started cannot be published',
      );
    }

    if (event.endDate <= event.startDate) {
      throw new BadRequestException(
        'End date must be after start date',
      );
    }

    // ==========================================
    // PUBLISH
    // ==========================================

    return this.prisma.event.update({
      where: {
        id: eventId,
      },

      data: {
        status: EventStatus.PUBLISHED,
      },

      include: {
        organization: {
          select: {
            id: true,
            name: true,
            slug: true,
          },
        },

        organizer: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
    });
  }

  // ============================================
  // CANCEL EVENT
  // ============================================

  async cancel(
    eventId: number,
    userId: number,
    userRole: UserRole,
  ) {
    const event =
      await this.authorization.requireEventManagement(
        eventId,
        userId,
        userRole,
      );

    if (
      event.status === EventStatus.CANCELLED
    ) {
      throw new BadRequestException(
        'Event is already cancelled',
      );
    }

    if (
      event.status === EventStatus.COMPLETED
    ) {
      throw new BadRequestException(
        'Completed events cannot be cancelled',
      );
    }

    return this.prisma.event.update({
      where: {
        id: eventId,
      },

      data: {
        status: EventStatus.CANCELLED,
      },

      include: {
        organization: {
          select: {
            id: true,
            name: true,
            slug: true,
          },
        },

        organizer: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
    });
  }

  // ============================================
  // DELETE DRAFT EVENT
  // ============================================

  async remove(
    eventId: number,
    userId: number,
    userRole: UserRole,
  ) {
    const event =
      await this.authorization.requireEventManagement(
        eventId,
        userId,
        userRole,
      );

    if (
      event.status !== EventStatus.DRAFT
    ) {
      throw new BadRequestException(
        'Only draft events can be permanently deleted. Published events should be cancelled instead.',
      );
    }

    await this.prisma.event.delete({
      where: {
        id: eventId,
      },
    });

    return {
      message: 'Event deleted successfully',
    };
  }

  // ============================================
  // GET USER'S MANAGEABLE EVENTS
  // ============================================

  async findMyEvents(
    userId: number,
    userRole: UserRole,
  ) {
    // ==========================================
    // SUPER ADMIN
    // ==========================================

    if (
      userRole === UserRole.SUPER_ADMIN
    ) {
      return this.prisma.event.findMany({
        include: {
          organization: {
            select: {
              id: true,
              name: true,
              slug: true,
            },
          },

          organizer: {
            select: {
              id: true,
              name: true,
              email: true,
            },
          },

          _count: {
            select: {
              registrations: {
                where: {
                  status: {
                    not:
                      RegistrationStatus.CANCELLED,
                  },
                },
              },
            },
          },
        },

        orderBy: {
          startDate: 'asc',
        },
      });
    }

    // ==========================================
    // GET MANAGEMENT MEMBERSHIPS
    // ==========================================

    const memberships =
      await this.prisma.organizationMember.findMany({
        where: {
          userId,

          role: {
            in: [
              OrganizationRole.OWNER,
              OrganizationRole.ADMIN,
              OrganizationRole.ORGANIZER,
            ],
          },
        },

        select: {
          organizationId: true,
          role: true,
        },
      });

    if (memberships.length === 0) {
      return [];
    }

    // ==========================================
    // OWNER / ADMIN ORGANIZATIONS
    // ==========================================

    const manageableOrganizationIds =
      memberships
        .filter(
          (membership) =>
            membership.role ===
              OrganizationRole.OWNER ||
            membership.role ===
              OrganizationRole.ADMIN,
        )
        .map(
          (membership) =>
            membership.organizationId,
        );

    // ==========================================
    // ORGANIZER ORGANIZATIONS
    // ==========================================

    const organizerOrganizationIds =
      memberships
        .filter(
          (membership) =>
            membership.role ===
            OrganizationRole.ORGANIZER,
        )
        .map(
          (membership) =>
            membership.organizationId,
        );

    // ==========================================
    // BUILD EVENT FILTER
    // ==========================================

    const conditions = [];

    if (
      manageableOrganizationIds.length > 0
    ) {
      conditions.push({
        organizationId: {
          in: manageableOrganizationIds,
        },
      });
    }

    if (
      organizerOrganizationIds.length > 0
    ) {
      conditions.push({
        organizationId: {
          in: organizerOrganizationIds,
        },

        organizerId: userId,
      });
    }

    if (conditions.length === 0) {
      return [];
    }

    // ==========================================
    // FETCH EVENTS
    // ==========================================

    return this.prisma.event.findMany({
      where: {
        OR: conditions,
      },

      include: {
        organization: {
          select: {
            id: true,
            name: true,
            slug: true,
          },
        },

        organizer: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },

        _count: {
          select: {
            registrations: {
              where: {
                status: {
                  not:
                    RegistrationStatus.CANCELLED,
                },
              },
            },
          },
        },
      },

      orderBy: {
        startDate: 'asc',
      },
    });
  }
}