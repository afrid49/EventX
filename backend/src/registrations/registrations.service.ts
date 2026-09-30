import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { Prisma } from '../generated/prisma/client.js';

import {
  EventStatus,
  RegistrationStatus,
  UserRole,
} from '../generated/prisma/enums.js';

import { PrismaService } from '../prisma/prisma.service.js';
import { AuthorizationService } from '../auth/authorization.service.js';

@Injectable()
export class RegistrationsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly authorization: AuthorizationService,
  ) {}

  // ============================================
  // REGISTER FOR EVENT
  // ============================================

  async register(
    userId: number,
    eventId: number,
  ) {
    const event =
      await this.prisma.event.findUnique({
        where: {
          id: eventId,
        },
      });

    if (!event) {
      throw new NotFoundException(
        'Event not found',
      );
    }

    if (
      event.status !==
      EventStatus.PUBLISHED
    ) {
      throw new ForbiddenException(
        'Registration is only available for published events',
      );
    }

    const now = new Date();

    if (now >= event.startDate) {
      throw new ForbiddenException(
        'Registration for this event has closed',
      );
    }

    const existingRegistration =
      await this.prisma.registration.findUnique({
        where: {
          userId_eventId: {
            userId,
            eventId,
          },
        },
      });

    // ==========================================
    // REACTIVATE CANCELLED REGISTRATION
    // ==========================================

    if (existingRegistration) {
      if (
        existingRegistration.status ===
        RegistrationStatus.CANCELLED
      ) {
        return this.prisma.registration.update({
          where: {
            id: existingRegistration.id,
          },

          data: {
            status:
              RegistrationStatus.REGISTERED,

            registeredAt: new Date(),
          },

          include: {
            event: {
              select: {
                id: true,
                title: true,
                location: true,
                startDate: true,
                endDate: true,
              },
            },
          },
        });
      }

      throw new ConflictException(
        'You are already registered for this event',
      );
    }

    // ==========================================
    // CREATE REGISTRATION
    // ==========================================

    try {
      return await this.prisma.registration.create({
        data: {
          userId,
          eventId,
          status:
            RegistrationStatus.REGISTERED,
        },

        include: {
          event: {
            select: {
              id: true,
              title: true,
              location: true,
              startDate: true,
              endDate: true,
            },
          },
        },
      });
    } catch (error) {
      if (
        error instanceof
          Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictException(
          'You are already registered for this event',
        );
      }

      throw error;
    }
  }

  // ============================================
  // CANCEL REGISTRATION
  // ============================================

  async cancel(
    userId: number,
    eventId: number,
  ) {
    const registration =
      await this.prisma.registration.findUnique({
        where: {
          userId_eventId: {
            userId,
            eventId,
          },
        },

        include: {
          event: {
            select: {
              id: true,
              title: true,
              startDate: true,
              endDate: true,
            },
          },
        },
      });

    if (!registration) {
      throw new NotFoundException(
        'Registration not found',
      );
    }

    if (
      registration.status ===
      RegistrationStatus.ATTENDED
    ) {
      throw new ConflictException(
        'You cannot cancel a registration after attending the event',
      );
    }

    if (
      registration.status ===
      RegistrationStatus.CANCELLED
    ) {
      throw new ConflictException(
        'Registration is already cancelled',
      );
    }

    if (
      registration.status !==
      RegistrationStatus.REGISTERED
    ) {
      throw new ConflictException(
        'This registration cannot be cancelled',
      );
    }

    const now = new Date();

    if (
      now >=
      registration.event.startDate
    ) {
      throw new ForbiddenException(
        'Registration cannot be cancelled after the event has started',
      );
    }

    return this.prisma.registration.update({
      where: {
        id: registration.id,
      },

      data: {
        status:
          RegistrationStatus.CANCELLED,
      },
    });
  }

  // ============================================
  // GET MY REGISTRATIONS
  // ============================================

  async getMyRegistrations(
    userId: number,
  ) {
    return this.prisma.registration.findMany({
      where: {
        userId,

        status: {
          not:
            RegistrationStatus.CANCELLED,
        },
      },

      include: {
        event: {
          select: {
            id: true,
            title: true,
            description: true,
            location: true,
            image: true,
            startDate: true,
            endDate: true,
            status: true,
            organizationId: true,
          },
        },
      },

      orderBy: {
        registeredAt: 'desc',
      },
    });
  }

  // ============================================
  // GET EVENT REGISTRATIONS
  // ============================================

  async getEventRegistrations(
    eventId: number,
    userId: number,
    userRole: UserRole,
  ) {
    await this.authorization.requireEventStaffAccess(
      eventId,
      userId,
      userRole,
    );

    return this.prisma.registration.findMany({
      where: {
        eventId,
      },

      select: {
        id: true,
        status: true,
        registeredAt: true,
        userId: true,

        user: {
          select: {
            id: true,
            name: true,
            email: true,
            avatar: true,
          },
        },
      },

      orderBy: {
        registeredAt: 'asc',
      },
    });
  }

  // ============================================
  // GET EVENT REGISTRATION STATS
  // ============================================

  async getEventRegistrationStats(
    eventId: number,
    userId: number,
    userRole: UserRole,
  ) {
    await this.authorization.requireEventStaffAccess(
      eventId,
      userId,
      userRole,
    );

    const [
      registered,
      attended,
      cancelled,
    ] = await Promise.all([
      this.prisma.registration.count({
        where: {
          eventId,
          status:
            RegistrationStatus.REGISTERED,
        },
      }),

      this.prisma.registration.count({
        where: {
          eventId,
          status:
            RegistrationStatus.ATTENDED,
        },
      }),

      this.prisma.registration.count({
        where: {
          eventId,
          status:
            RegistrationStatus.CANCELLED,
        },
      }),
    ]);

    return {
      eventId,

      totalRegistrations:
        registered +
        attended +
        cancelled,

      registered,
      attended,
      cancelled,
    };
  }

  // ============================================
  // MARK REGISTRATION AS ATTENDED
  // ============================================

  async markAsAttended(
    registrationId: number,
    userId: number,
    userRole: UserRole,
  ) {
    const registration =
      await this.prisma.registration.findUnique({
        where: {
          id: registrationId,
        },

        include: {
          event: {
            select: {
              id: true,
              startDate: true,
              endDate: true,
              status: true,
            },
          },
        },
      });

    if (!registration) {
      throw new NotFoundException(
        'Registration not found',
      );
    }

    await this.authorization.requireEventStaffAccess(
      registration.event.id,
      userId,
      userRole,
    );

    if (
      registration.status ===
      RegistrationStatus.CANCELLED
    ) {
      throw new ConflictException(
        'Cancelled registration cannot be marked as attended',
      );
    }

    if (
      registration.status ===
      RegistrationStatus.ATTENDED
    ) {
      throw new ConflictException(
        'Participant is already marked as attended',
      );
    }

    if (
      registration.status !==
      RegistrationStatus.REGISTERED
    ) {
      throw new ConflictException(
        'Only registered participants can be marked as attended',
      );
    }

    if (
      registration.event.status !==
        EventStatus.PUBLISHED &&
      registration.event.status !==
        EventStatus.ONGOING
    ) {
      throw new ForbiddenException(
        'Attendance is not available for this event',
      );
    }

    const now = new Date();

    if (
      now <
      registration.event.startDate
    ) {
      throw new ForbiddenException(
        'Attendance cannot be marked before the event starts',
      );
    }

    if (
      now >=
      registration.event.endDate
    ) {
      throw new ForbiddenException(
        'Attendance cannot be marked after the event has ended',
      );
    }

    // ==========================================
    // ATOMIC ATTENDANCE UPDATE
    // ==========================================

    const result =
      await this.prisma.registration.updateMany({
        where: {
          id: registrationId,
          status:
            RegistrationStatus.REGISTERED,
        },

        data: {
          status:
            RegistrationStatus.ATTENDED,
        },
      });

    if (result.count === 0) {
      throw new ConflictException(
        'Participant is already marked as attended',
      );
    }

    return this.prisma.registration.findUnique({
      where: {
        id: registrationId,
      },

      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            avatar: true,
          },
        },

        event: {
          select: {
            id: true,
            title: true,
          },
        },
      },
    });
  }

  // ============================================
  // QR CHECK-IN
  // ============================================

  async checkIn(
    token: string,
    userId: number,
    userRole: UserRole,
  ) {
    const cleanToken =
      token.trim();

    if (!cleanToken) {
      throw new ForbiddenException(
        'Invalid check-in token',
      );
    }

    const registration =
      await this.prisma.registration.findUnique({
        where: {
          checkInToken: cleanToken,
        },

        include: {
          user: {
            select: {
              id: true,
              name: true,
              email: true,
              avatar: true,
            },
          },

          event: {
            select: {
              id: true,
              title: true,
              startDate: true,
              endDate: true,
              status: true,
            },
          },
        },
      });

    if (!registration) {
      throw new NotFoundException(
        'Invalid check-in QR code',
      );
    }

    await this.authorization.requireEventStaffAccess(
      registration.event.id,
      userId,
      userRole,
    );

    if (
      registration.event.status !==
        EventStatus.PUBLISHED &&
      registration.event.status !==
        EventStatus.ONGOING
    ) {
      throw new ForbiddenException(
        'Check-in is not available for this event',
      );
    }

    if (
      registration.status ===
      RegistrationStatus.CANCELLED
    ) {
      throw new ConflictException(
        'This registration has been cancelled',
      );
    }

    if (
      registration.status ===
      RegistrationStatus.ATTENDED
    ) {
      return {
        message:
          'Participant is already checked in',

        alreadyAttended: true,

        registration: {
          id:
            registration.id,

          status:
            registration.status,

          registeredAt:
            registration.registeredAt,

          participant:
            registration.user,

          event:
            registration.event,
        },
      };
    }

    if (
      registration.status !==
      RegistrationStatus.REGISTERED
    ) {
      throw new ConflictException(
        'Only registered participants can check in',
      );
    }

    const now = new Date();

    if (
      now <
      registration.event.startDate
    ) {
      throw new ForbiddenException(
        'Check-in is not available before the event starts',
      );
    }

    if (
      now >=
      registration.event.endDate
    ) {
      throw new ForbiddenException(
        'Check-in is closed because the event has ended',
      );
    }

    // ==========================================
    // ATOMIC CHECK-IN
    // ==========================================

    const result =
      await this.prisma.registration.updateMany({
        where: {
          id: registration.id,
          status:
            RegistrationStatus.REGISTERED,
        },

        data: {
          status:
            RegistrationStatus.ATTENDED,
        },
      });

    // Another staff member may have checked
    // the participant in at the same time.
    if (result.count === 0) {
      const currentRegistration =
        await this.prisma.registration.findUnique({
          where: {
            id: registration.id,
          },

          select: {
            id: true,
            status: true,
            registeredAt: true,
          },
        });

      if (
        currentRegistration?.status ===
        RegistrationStatus.ATTENDED
      ) {
        return {
          message:
            'Participant is already checked in',

          alreadyAttended: true,

          registration: {
            id:
              currentRegistration.id,

            status:
              currentRegistration.status,

            registeredAt:
              currentRegistration.registeredAt,

            participant:
              registration.user,

            event:
              registration.event,
          },
        };
      }

      throw new ConflictException(
        'Unable to complete check-in',
      );
    }

    return {
      message:
        'Participant checked in successfully',

      alreadyAttended: false,

      registration: {
        id:
          registration.id,

        status:
          RegistrationStatus.ATTENDED,

        registeredAt:
          registration.registeredAt,

        participant:
          registration.user,

        event:
          registration.event,
      },
    };
  }
}