import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import {
  EventStatus,
  RegistrationStatus,
  UserRole,
} from '../generated/prisma/enums.js';

import { PrismaService } from '../prisma/prisma.service.js';

@Injectable()
export class RegistrationsService {
  constructor(private readonly prisma: PrismaService) {}

  async register(userId: number, eventId: number) {
    const event = await this.prisma.event.findUnique({
      where: {
        id: eventId,
      },
    });

    if (!event) {
      throw new NotFoundException('Event not found');
    }

    if (event.status !== EventStatus.PUBLISHED) {
      throw new ForbiddenException(
        'Registration is only available for published events',
      );
    }

    if (new Date() > event.endDate) {
      throw new ForbiddenException(
        'Registration for this event has ended',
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
            status: RegistrationStatus.REGISTERED,
            registeredAt: new Date(),
          },
        });
      }

      throw new ConflictException(
        'You are already registered for this event',
      );
    }

    return this.prisma.registration.create({
      data: {
        userId,
        eventId,
        status: RegistrationStatus.REGISTERED,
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

  async cancel(userId: number, eventId: number) {
    const registration =
      await this.prisma.registration.findUnique({
        where: {
          userId_eventId: {
            userId,
            eventId,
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
      RegistrationStatus.CANCELLED
    ) {
      throw new ConflictException(
        'Registration is already cancelled',
      );
    }

    return this.prisma.registration.update({
      where: {
        id: registration.id,
      },
      data: {
        status: RegistrationStatus.CANCELLED,
      },
    });
  }

  async getMyRegistrations(userId: number) {
    return this.prisma.registration.findMany({
      where: {
        userId,
        status: RegistrationStatus.REGISTERED,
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
          },
        },
      },
      orderBy: {
        registeredAt: 'desc',
      },
    });
  }

  async getEventRegistrations(
    eventId: number,
    userId: number,
    userRole: UserRole,
  ) {
    const event = await this.prisma.event.findUnique({
      where: {
        id: eventId,
      },
    });

    if (!event) {
      throw new NotFoundException('Event not found');
    }

    if (
      userRole !== UserRole.ADMIN &&
      event.organizerId !== userId
    ) {
      throw new ForbiddenException(
        'You can only view registrations for your own events',
      );
    }

    return this.prisma.registration.findMany({
      where: {
        eventId,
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
      },
      orderBy: {
        registeredAt: 'asc',
      },
    });
  }

  async getEventRegistrationStats(
    eventId: number,
    userId: number,
    userRole: UserRole,
  ) {
    const event = await this.prisma.event.findUnique({
      where: {
        id: eventId,
      },
    });

    if (!event) {
      throw new NotFoundException('Event not found');
    }

    if (
      userRole !== UserRole.ADMIN &&
      event.organizerId !== userId
    ) {
      throw new ForbiddenException(
        'You can only view statistics for your own events',
      );
    }

    const [registered, attended, cancelled] =
      await Promise.all([
        this.prisma.registration.count({
          where: {
            eventId,
            status: RegistrationStatus.REGISTERED,
          },
        }),

        this.prisma.registration.count({
          where: {
            eventId,
            status: RegistrationStatus.ATTENDED,
          },
        }),

        this.prisma.registration.count({
          where: {
            eventId,
            status: RegistrationStatus.CANCELLED,
          },
        }),
      ]);

    return {
      eventId,
      totalRegistrations:
        registered + attended + cancelled,
      registered,
      attended,
      cancelled,
    };
  }
}