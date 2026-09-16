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

  // ============================================
  // REGISTER FOR AN EVENT
  // ============================================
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

  // ============================================
// CANCEL REGISTRATION
// ============================================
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

  // A participant cannot cancel after attending.
  if (
    registration.status ===
    RegistrationStatus.ATTENDED
  ) {
    throw new ConflictException(
      'You cannot cancel a registration after attending the event',
    );
  }

  // Prevent cancelling an already cancelled registration.
  if (
    registration.status ===
    RegistrationStatus.CANCELLED
  ) {
    throw new ConflictException(
      'Registration is already cancelled',
    );
  }

  // Only REGISTERED registrations can be cancelled.
  if (
    registration.status !==
    RegistrationStatus.REGISTERED
  ) {
    throw new ConflictException(
      'This registration cannot be cancelled',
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
  // ============================================
  // GET CURRENT USER'S REGISTRATIONS
  // ============================================
  async getMyRegistrations(userId: number) {
  return this.prisma.registration.findMany({
    where: {
      userId,
      status: {
        not: RegistrationStatus.CANCELLED,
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
    const event = await this.prisma.event.findUnique({
      where: {
        id: eventId,
      },
    });

    if (!event) {
      throw new NotFoundException('Event not found');
    }

    // Only organizer of the event or admin can view registrations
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

  // ============================================
  // GET EVENT REGISTRATION STATISTICS
  // ============================================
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

    // Only organizer of the event or admin can view statistics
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

  // ============================================
  // MARK PARTICIPANT AS ATTENDED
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
          event: true,
        },
      });

    // Registration does not exist
    if (!registration) {
      throw new NotFoundException(
        'Registration not found',
      );
    }

    // Only the organizer of this event or an admin
    // can mark the participant as attended
    if (
      userRole !== UserRole.ADMIN &&
      registration.event.organizerId !== userId
    ) {
      throw new ForbiddenException(
        'You can only manage registrations for your own events',
      );
    }

    // A cancelled registration cannot be marked as attended
    if (
      registration.status ===
      RegistrationStatus.CANCELLED
    ) {
      throw new ConflictException(
        'Cancelled registration cannot be marked as attended',
      );
    }

    // Prevent marking the same participant twice
    if (
      registration.status ===
      RegistrationStatus.ATTENDED
    ) {
      throw new ConflictException(
        'Participant is already marked as attended',
      );
    }

    // Update registration status
    return this.prisma.registration.update({
      where: {
        id: registrationId,
      },
      data: {
        status: RegistrationStatus.ATTENDED,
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
  async checkIn(
  token: string,
  userId: number,
  userRole: UserRole,
) {
  const registration =
    await this.prisma.registration.findUnique({
      where: {
        checkInToken: token,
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
            organizerId: true,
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

  // Only ADMIN or the event's ORGANIZER can scan/check in participants.
  if (
    userRole !== UserRole.ADMIN &&
    registration.event.organizerId !== userId
  ) {
    throw new ForbiddenException(
      'You can only check in participants for your own events',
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

  // If already attended, return a friendly response instead
  // of treating it as a server error.
  if (
    registration.status ===
    RegistrationStatus.ATTENDED
  ) {
    return {
      message: 'Participant is already checked in',
      alreadyAttended: true,
      registration: {
        id: registration.id,
        status: registration.status,
        registeredAt: registration.registeredAt,
        participant: registration.user,
        event: registration.event,
      },
    };
  }

  const updatedRegistration =
    await this.prisma.registration.update({
      where: {
        id: registration.id,
      },
      data: {
        status: RegistrationStatus.ATTENDED,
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
          },
        },
      },
    });

  return {
    message: 'Participant checked in successfully',
    alreadyAttended: false,
    registration: {
      id: updatedRegistration.id,
      status: updatedRegistration.status,
      registeredAt:
        updatedRegistration.registeredAt,
      participant: updatedRegistration.user,
      event: updatedRegistration.event,
    },
  };
}
}