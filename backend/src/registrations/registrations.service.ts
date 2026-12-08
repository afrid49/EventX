
import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { Prisma } from '../generated/prisma/client.js';

import {
  EventStatus,
  EventVisibility,
  RegistrationStatus,
  UserRole,
} from '../generated/prisma/enums.js';

import { PrismaService } from '../prisma/prisma.service.js';
import { AuthorizationService } from '../auth/authorization.service.js';

function getEventDayStart(startDate: Date, timeZone: string): Date {
  const dateFormatter = new Intl.DateTimeFormat('en-US', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });

  const dateParts = dateFormatter.formatToParts(startDate);

  const getPart = (type: Intl.DateTimeFormatPartTypes): number => {
    const value = dateParts.find((part) => part.type === type)?.value;

    if (!value) {
      throw new Error(`Unable to resolve event date part: ${type}`);
    }

    return Number(value);
  };

  const year = getPart('year');
  const month = getPart('month');
  const day = getPart('day');

  const targetUtc = Date.UTC(year, month - 1, day);

  const timeFormatter = new Intl.DateTimeFormat('en-US', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
  });

  let candidate = targetUtc;

  for (let attempt = 0; attempt < 6; attempt++) {
    const parts = timeFormatter.formatToParts(new Date(candidate));
    const values: Record<string, number> = {};

    for (const part of parts) {
      if (part.type !== 'literal') {
        values[part.type] = Number(part.value);
      }
    }

    const representedUtc = Date.UTC(
      values.year,
      values.month - 1,
      values.day,
      values.hour,
      values.minute,
      values.second,
    );

    const offset = representedUtc - candidate;
    const nextCandidate = targetUtc - offset;

    if (nextCandidate === candidate) {
      break;
    }

    candidate = nextCandidate;
  }

  const result = new Date(candidate);

  if (Number.isNaN(result.getTime())) {
    throw new Error('Unable to calculate event day start');
  }

  return result;
}

function assertEventCheckInWindow(
  startDate: Date,
  endDate: Date,
  timeZone: string,
  now: Date,
): void {
  let eventDayStart: Date;

  try {
    eventDayStart = getEventDayStart(startDate, timeZone);
  } catch {
    throw new ForbiddenException(
      'The event timezone is invalid. Please contact the event organizer.',
    );
  }

  if (now < eventDayStart) {
    throw new ForbiddenException(
      'Check-in is only available from midnight on the event date',
    );
  }

  if (now >= endDate) {
    throw new ForbiddenException(
      'Check-in is closed because the event has ended',
    );
  }
}

@Injectable()
export class RegistrationsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly authorization: AuthorizationService,
  ) {}

  async register(userId: number, eventId: number) {
    try {
      return await this.prisma.$transaction(async (tx) => {
        const lockedEvent = await tx.$queryRaw<{ id: number }[]>`
          SELECT "id"
          FROM "Event"
          WHERE "id" = ${eventId}
          FOR UPDATE
        `;

        if (lockedEvent.length === 0) {
          throw new NotFoundException('Event not found');
        }

        const event = await tx.event.findFirst({
          where: {
            id: eventId,
            deletedAt: null,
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

        const now = new Date();

        if (now >= event.startDate) {
          throw new ForbiddenException(
            'Registration for this event has closed',
          );
        }

        if (event.visibility === EventVisibility.PRIVATE) {
          const membership = await tx.organizationMember.findUnique({
            where: {
              userId_organizationId: {
                userId,
                organizationId: event.organizationId,
              },
            },
          });

          if (!membership) {
            throw new ForbiddenException(
              'Only organization members can register for this private event',
            );
          }
        }

        const existingRegistration =
          await tx.registration.findUnique({
            where: {
              userId_eventId: {
                userId,
                eventId,
              },
            },
          });

        if (
          existingRegistration &&
          existingRegistration.status !== RegistrationStatus.CANCELLED
        ) {
          throw new ConflictException(
            'You are already registered for this event',
          );
        }

        if (event.capacity !== null) {
          const activeCount = await tx.registration.count({
            where: {
              eventId,
              deletedAt: null,
              status: {
                not: RegistrationStatus.CANCELLED,
              },
            },
          });

          if (activeCount >= event.capacity) {
            throw new ConflictException(
              'This event has reached its capacity',
            );
          }
        }

        if (existingRegistration) {
          const restored = await tx.registration.updateMany({
            where: {
              id: existingRegistration.id,
              userId,
              eventId,
              deletedAt: null,
              status: RegistrationStatus.CANCELLED,
            },
            data: {
              status: RegistrationStatus.REGISTERED,
              registeredAt: now,
              attendedAt: null,
              cancelledAt: null,
              cancelledByUserId: null,
              cancellationReason: null,
            },
          });

          if (restored.count === 0) {
            throw new ConflictException(
              'Registration could not be restored. Please try again.',
            );
          }

          return tx.registration.findUniqueOrThrow({
            where: {
              id: existingRegistration.id,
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

        return tx.registration.create({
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
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictException(
          'You are already registered for this event',
        );
      }

      throw error;
    }
  }

  async cancel(userId: number, eventId: number) {
    const candidate = await this.prisma.registration.findFirst({
      where: {
        userId,
        eventId,
        deletedAt: null,
      },
      select: {
        id: true,
      },
    });

    if (!candidate) {
      throw new NotFoundException('Registration not found');
    }

    return this.prisma.$transaction(async (tx) => {
      await tx.$queryRaw<{ id: number }[]>`
        SELECT "id"
        FROM "Event"
        WHERE "id" = ${eventId}
        FOR UPDATE
      `;

      const registration = await tx.registration.findFirst({
        where: {
          id: candidate.id,
          userId,
          eventId,
          deletedAt: null,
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
        throw new NotFoundException('Registration not found');
      }

      if (registration.status === RegistrationStatus.ATTENDED) {
        throw new ConflictException(
          'You cannot cancel a registration after attending the event',
        );
      }

      if (registration.status === RegistrationStatus.CANCELLED) {
        throw new ConflictException('Registration is already cancelled');
      }

      const now = new Date();

      if (now >= registration.event.startDate) {
        throw new ForbiddenException(
          'Registration cannot be cancelled after the event has started',
        );
      }

      const result = await tx.registration.updateMany({
        where: {
          id: registration.id,
          userId,
          deletedAt: null,
          status: RegistrationStatus.REGISTERED,
        },
        data: {
          status: RegistrationStatus.CANCELLED,
          cancelledAt: now,
          cancelledByUserId: userId,
        },
      });

      if (result.count === 0) {
        throw new ConflictException(
          'Registration could not be cancelled because its status has changed',
        );
      }

      return tx.registration.findUniqueOrThrow({
        where: {
          id: registration.id,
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
    });
  }

  async getMyRegistrations(userId: number) {
    return this.prisma.registration.findMany({
      where: {
        userId,
        deletedAt: null,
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
        deletedAt: null,
      },
      select: {
        id: true,
        status: true,
        registeredAt: true,
        attendedAt: true,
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

    const [registered, attended, cancelled] = await Promise.all([
      this.prisma.registration.count({
        where: {
          eventId,
          deletedAt: null,
          status: RegistrationStatus.REGISTERED,
        },
      }),
      this.prisma.registration.count({
        where: {
          eventId,
          deletedAt: null,
          status: RegistrationStatus.ATTENDED,
        },
      }),
      this.prisma.registration.count({
        where: {
          eventId,
          deletedAt: null,
          status: RegistrationStatus.CANCELLED,
        },
      }),
    ]);

    return {
      eventId,
      totalRegistrations: registered + attended + cancelled,
      registered,
      attended,
      cancelled,
    };
  }

  async markAsAttended(
    registrationId: number,
    userId: number,
    userRole: UserRole,
  ) {
    const registration = await this.prisma.registration.findFirst({
      where: {
        id: registrationId,
        deletedAt: null,
      },
      include: {
        event: {
          select: {
            id: true,
            startDate: true,
            endDate: true,
            timezone: true,
            status: true,
            deletedAt: true,
          },
        },
      },
    });

    if (!registration || registration.event.deletedAt) {
      throw new NotFoundException('Registration not found');
    }

    await this.authorization.requireEventStaffAccess(
      registration.event.id,
      userId,
      userRole,
    );

    if (registration.status === RegistrationStatus.CANCELLED) {
      throw new ConflictException(
        'Cancelled registration cannot be marked as attended',
      );
    }

    if (registration.status === RegistrationStatus.ATTENDED) {
      throw new ConflictException(
        'Participant is already marked as attended',
      );
    }

    if (
      registration.event.status !== EventStatus.PUBLISHED &&
      registration.event.status !== EventStatus.ONGOING
    ) {
      throw new ForbiddenException(
        'Attendance is not available for this event',
      );
    }

    const now = new Date();

    assertEventCheckInWindow(
      registration.event.startDate,
      registration.event.endDate,
      registration.event.timezone,
      now,
    );

    const result = await this.prisma.registration.updateMany({
      where: {
        id: registrationId,
        deletedAt: null,
        status: RegistrationStatus.REGISTERED,
      },
      data: {
        status: RegistrationStatus.ATTENDED,
        attendedAt: now,
      },
    });

    if (result.count === 0) {
      const current = await this.prisma.registration.findFirst({
        where: {
          id: registrationId,
          deletedAt: null,
        },
        select: {
          status: true,
        },
      });

      if (!current) {
        throw new NotFoundException('Registration not found');
      }

      if (current.status === RegistrationStatus.ATTENDED) {
        throw new ConflictException(
          'Participant is already marked as attended',
        );
      }

      throw new ConflictException(
        'Registration status has changed. Attendance could not be updated.',
      );
    }

    return this.prisma.registration.findFirstOrThrow({
      where: {
        id: registrationId,
        deletedAt: null,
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
    eventId: number,
    userId: number,
    userRole: UserRole,
  ) {
    const cleanToken = token.trim();

    if (!cleanToken) {
      throw new ForbiddenException('Invalid check-in token');
    }

    const registration = await this.prisma.registration.findFirst({
      where: {
        checkInToken: cleanToken,
        eventId,
        deletedAt: null,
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
            timezone: true,
            status: true,
            deletedAt: true,
          },
        },
      },
    });

    if (!registration || registration.event.deletedAt) {
      throw new NotFoundException(
        'Invalid QR code for this event',
      );
    }

    await this.authorization.requireEventStaffAccess(
      eventId,
      userId,
      userRole,
    );

    if (
      registration.event.status !== EventStatus.PUBLISHED &&
      registration.event.status !== EventStatus.ONGOING
    ) {
      throw new ForbiddenException(
        'Check-in is not available for this event',
      );
    }

    if (registration.status === RegistrationStatus.CANCELLED) {
      throw new ConflictException(
        'This registration has been cancelled',
      );
    }

    if (registration.status === RegistrationStatus.ATTENDED) {
      return {
        message: 'Participant is already checked in',
        alreadyAttended: true,
        registration: {
          id: registration.id,
          status: registration.status,
          registeredAt: registration.registeredAt,
          attendedAt: registration.attendedAt,
          participant: registration.user,
          event: registration.event,
        },
      };
    }

    const now = new Date();

    assertEventCheckInWindow(
      registration.event.startDate,
      registration.event.endDate,
      registration.event.timezone,
      now,
    );

    const result = await this.prisma.registration.updateMany({
      where: {
        id: registration.id,
        eventId,
        deletedAt: null,
        status: RegistrationStatus.REGISTERED,
      },
      data: {
        status: RegistrationStatus.ATTENDED,
        attendedAt: now,
      },
    });

    if (result.count === 0) {
      const current = await this.prisma.registration.findFirst({
        where: {
          id: registration.id,
          eventId,
          deletedAt: null,
        },
        select: {
          id: true,
          status: true,
          registeredAt: true,
          attendedAt: true,
        },
      });

      if (!current) {
        throw new NotFoundException('Registration not found');
      }

      if (current.status === RegistrationStatus.ATTENDED) {
        return {
          message: 'Participant is already checked in',
          alreadyAttended: true,
          registration: {
            id: current.id,
            status: current.status,
            registeredAt: current.registeredAt,
            attendedAt: current.attendedAt,
            participant: registration.user,
            event: registration.event,
          },
        };
      }

      if (current.status === RegistrationStatus.CANCELLED) {
        throw new ConflictException(
          'This registration has been cancelled',
        );
      }

      throw new ConflictException(
        'Unable to complete check-in. Registration status has changed.',
      );
    }

    return {
      message: 'Participant checked in successfully',
      alreadyAttended: false,
      registration: {
        id: registration.id,
        status: RegistrationStatus.ATTENDED,
        registeredAt: registration.registeredAt,
        attendedAt: now,
        participant: registration.user,
        event: registration.event,
      },
    };
  }
}
