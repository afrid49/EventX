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
    const event =
      await this.prisma.event.findUnique({
        where: {
          id: eventId,
        },
        select: {
          id: true,
          title: true,
        },
      });

    if (!event) {
      throw new NotFoundException(
        'Event not found',
      );
    }

    const registration =
      await this.prisma.registration.findUnique({
        where: {
          userId_eventId: {
            userId,
            eventId,
          },
        },
        select: {
          id: true,
          status: true,
        },
      });

    if (!registration) {
      throw new ForbiddenException(
        'You must be registered for this event before submitting feedback',
      );
    }

    if (
      registration.status !==
      RegistrationStatus.ATTENDED
    ) {
      throw new ForbiddenException(
        'You can submit feedback only after attending the event',
      );
    }

    const existingFeedback =
      await this.prisma.feedback.findUnique({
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

    try {
      const feedback =
        await this.prisma.feedback.create({
          data: {
            rating: dto.rating,
            comment:
              dto.comment?.trim() || null,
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

      return {
        message:
          'Feedback submitted successfully',
        feedback,
      };
    } catch (error) {
      if (
        error instanceof
          Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictException(
          'You have already submitted feedback for this event',
        );
      }

      throw error;
    }
  }

  // ============================================
  // GET MY FEEDBACK
  // ============================================

  async getMyFeedback(
    eventId: number,
    userId: number,
  ) {
    const event =
      await this.prisma.event.findUnique({
        where: {
          id: eventId,
        },
        select: {
          id: true,
          title: true,
        },
      });

    if (!event) {
      throw new NotFoundException(
        'Event not found',
      );
    }

    const feedback =
      await this.prisma.feedback.findUnique({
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
    const event =
      await this.authorization.getEventWithOrganization(
        eventId,
      );

    if (
      userRole === UserRole.SUPER_ADMIN
    ) {
      return event;
    }

    const membership =
      await this.authorization.getOrganizationMembership(
        userId,
        event.organizationId,
      );

    if (
      membership.role ===
        OrganizationRole.OWNER ||
      membership.role ===
        OrganizationRole.ADMIN
    ) {
      return event;
    }

    if (
      membership.role ===
      OrganizationRole.ORGANIZER
    ) {
      if (
        event.organizerId !== userId
      ) {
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
            email: true,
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
    const event =
      await this.requireFeedbackManagement(
        eventId,
        userId,
        userRole,
      );

    const feedbacks =
      await this.prisma.feedback.findMany({
        where: {
          eventId,
        },
        select: {
          rating: true,
        },
      });

    const totalResponses =
      feedbacks.length;

    const averageRating =
      totalResponses > 0
        ? feedbacks.reduce(
            (sum, feedback) =>
              sum + feedback.rating,
            0,
          ) / totalResponses
        : 0;

    const ratingDistribution = {
      1: 0,
      2: 0,
      3: 0,
      4: 0,
      5: 0,
    };

    for (const feedback of feedbacks) {
      const rating =
        feedback.rating as
          | 1
          | 2
          | 3
          | 4
          | 5;

      ratingDistribution[rating]++;
    }

    return {
      eventId: event.id,
      eventTitle: event.title,
      totalResponses,
      averageRating: Number(
        averageRating.toFixed(2),
      ),
      ratingDistribution,
    };
  }
}