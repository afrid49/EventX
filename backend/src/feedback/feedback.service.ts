
import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { Prisma } from '../generated/prisma/client.js';

import {
  OrganizationRole,
  RegistrationStatus,
  UserRole,
} from '../generated/prisma/enums.js';

import { PrismaService } from '../prisma/prisma.service.js';
import { AuthorizationService } from '../auth/authorization.service.js';

import { CreateFeedbackDto } from './dto/create-feedback.dto.js';

@Injectable()
export class FeedbackService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly authorization: AuthorizationService,
  ) {}

  // ============================================
  // SUBMIT FEEDBACK
  // ============================================

  async create(
    eventId: number,
    userId: number,
    dto: CreateFeedbackDto,
  ) {
    try {
      const feedback = await this.createFeedbackWithRetry(
        eventId,
        userId,
        dto,
      );

      return {
        message: 'Feedback submitted successfully',
        feedback,
      };
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError
      ) {
        if (error.code === 'P2002') {
          throw new ConflictException(
            'You have already submitted feedback for this event',
          );
        }

        if (error.code === 'P2034') {
          throw new ConflictException(
            'Your feedback could not be submitted due to a concurrent update. Please try again.',
          );
        }
      }

      throw error;
    }
  }

  private async createFeedbackWithRetry(
    eventId: number,
    userId: number,
    dto: CreateFeedbackDto,
  ) {
    const maxAttempts = 3;

    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      try {
        return await this.prisma.$transaction(
          async (tx) => {
            const event = await tx.event.findFirst({
              where: {
                id: eventId,
                deletedAt: null,
              },
              select: {
                id: true,
                title: true,
              },
            });

            if (!event) {
              throw new NotFoundException('Event not found');
            }

            const registration =
              await tx.registration.findUnique({
                where: {
                  userId_eventId: {
                    userId,
                    eventId,
                  },
                },
                select: {
                  status: true,
                  deletedAt: true,
                },
              });

            if (
              !registration ||
              registration.deletedAt !== null
            ) {
              throw new ForbiddenException(
                'You must have a valid registration for this event before submitting feedback',
              );
            }

            if (
              registration.status !== RegistrationStatus.ATTENDED
            ) {
              throw new ForbiddenException(
                'You can submit feedback only after attending the event',
              );
            }

            const existingFeedback =
              await tx.feedback.findUnique({
                where: {
                  userId_eventId: {
                    userId,
                    eventId,
                  },
                },
                select: {
                  id: true,
                },
              });

            if (existingFeedback) {
              throw new ConflictException(
                'You have already submitted feedback for this event',
              );
            }

            return tx.feedback.create({
              data: {
                rating: dto.rating,
                comment: dto.comment?.trim() || null,
                userId,
                eventId,
              },
              include: {
                event: {
                  select: {
                    id: true,
                    title: true,
                  },
                },
              },
            });
          },
          {
            isolationLevel:
              Prisma.TransactionIsolationLevel.Serializable,
          },
        );
      } catch (error) {
        const isSerializationConflict =
          error instanceof Prisma.PrismaClientKnownRequestError &&
          error.code === 'P2034';

        if (
          isSerializationConflict &&
          attempt < maxAttempts
        ) {
          continue;
        }

        throw error;
      }
    }

    throw new ConflictException(
      'Unable to submit feedback. Please try again.',
    );
  }

  // ============================================
  // GET MY FEEDBACK
  // ============================================

  async getMyFeedback(
    eventId: number,
    userId: number,
  ) {
    const event = await this.prisma.event.findFirst({
      where: {
        id: eventId,
        deletedAt: null,
      },
      select: {
        id: true,
        title: true,
      },
    });

    if (!event) {
      throw new NotFoundException('Event not found');
    }

    const feedback = await this.prisma.feedback.findUnique({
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
          },
        },
      },
    });

    if (!feedback) {
      return {
        submitted: false,
        feedback: null,
      };
    }

    return {
      submitted: true,
      feedback,
    };
  }

  // ============================================
  // REQUIRE FEEDBACK MANAGEMENT ACCESS
  // ============================================

  private async requireFeedbackManagement(
    eventId: number,
    userId: number,
    userRole: UserRole,
  ) {
    const event = await this.prisma.event.findFirst({
      where: {
        id: eventId,
        deletedAt: null,
      },
      select: {
        id: true,
        title: true,
        organizationId: true,
        organizerId: true,
      },
    });

    if (!event) {
      throw new NotFoundException('Event not found');
    }

    if (userRole === UserRole.SUPER_ADMIN) {
      return event;
    }

    const membership =
      await this.authorization.getOrganizationMembership(
        userId,
        event.organizationId,
      );

    if (
      membership.role === OrganizationRole.OWNER ||
      membership.role === OrganizationRole.ADMIN
    ) {
      return event;
    }

    if (membership.role === OrganizationRole.ORGANIZER) {
      if (event.organizerId !== userId) {
        throw new ForbiddenException(
          'You can only view feedback for events you organize',
        );
      }

      return event;
    }

    throw new ForbiddenException(
      'You do not have permission to view feedback for this event',
    );
  }

  // ============================================
  // GET EVENT FEEDBACK
  // ============================================

  async getEventFeedback(
    eventId: number,
    userId: number,
    userRole: UserRole,
  ) {
    await this.requireFeedbackManagement(
      eventId,
      userId,
      userRole,
    );

    return this.prisma.feedback.findMany({
      where: {
        eventId,
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            avatar: true,
          },
        },
        event: {
          select: {
            id: true,
            title: true,
            organizationId: true,
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });
  }

  // ============================================
  // GET FEEDBACK STATISTICS
  // ============================================

  async getStats(
    eventId: number,
    userId: number,
    userRole: UserRole,
  ) {
    const event = await this.requireFeedbackManagement(
      eventId,
      userId,
      userRole,
    );

    const [aggregate, groupedRatings] = await Promise.all([
      this.prisma.feedback.aggregate({
        where: {
          eventId,
        },
        _count: {
          _all: true,
        },
        _avg: {
          rating: true,
        },
      }),

      this.prisma.feedback.groupBy({
        by: ['rating'],
        where: {
          eventId,
        },
        _count: {
          _all: true,
        },
      }),
    ]);

    const ratingDistribution: Record<number, number> = {
      1: 0,
      2: 0,
      3: 0,
      4: 0,
      5: 0,
    };

    for (const group of groupedRatings) {
      ratingDistribution[group.rating] = group._count._all;
    }

    return {
      eventId: event.id,
      eventTitle: event.title,
      totalResponses: aggregate._count._all,
      averageRating: Number(
        (aggregate._avg.rating ?? 0).toFixed(2),
      ),
      ratingDistribution,
    };
  }
}
