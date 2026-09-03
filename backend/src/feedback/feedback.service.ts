import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import {
  RegistrationStatus,
  UserRole,
} from '../generated/prisma/enums.js';

import { PrismaService } from '../prisma/prisma.service.js';
import { CreateFeedbackDto } from './dto/create-feedback.dto.js';

@Injectable()
export class FeedbackService {
  constructor(private readonly prisma: PrismaService) {}

  async create(
    eventId: number,
    userId: number,
    dto: CreateFeedbackDto,
  ) {
    // Check whether the event exists
    const event = await this.prisma.event.findUnique({
      where: {
        id: eventId,
      },
    });

    if (!event) {
      throw new NotFoundException('Event not found');
    }

    // Check participant registration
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
      throw new ForbiddenException(
        'You must be registered for this event before submitting feedback',
      );
    }

    // Only participants who attended can submit feedback
    if (
      registration.status !==
      RegistrationStatus.ATTENDED
    ) {
      throw new ForbiddenException(
        'You can submit feedback only after attending the event',
      );
    }

    // Check whether feedback already exists
    const existingFeedback =
      await this.prisma.feedback.findUnique({
        where: {
          userId_eventId: {
            userId,
            eventId,
          },
        },
      });

    if (existingFeedback) {
      throw new ConflictException(
        'You have already submitted feedback for this event',
      );
    }

    // Create feedback
    const feedback =
      await this.prisma.feedback.create({
        data: {
          rating: dto.rating,
          comment: dto.comment,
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
      message: 'Feedback submitted successfully',
      feedback,
    };
  }

  async getMyFeedback(
    eventId: number,
    userId: number,
  ) {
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

  async getEventFeedback(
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

    // Only admin or event organizer can view feedback
    if (
      userRole !== UserRole.ADMIN &&
      event.organizerId !== userId
    ) {
      throw new ForbiddenException(
        'You can only view feedback for your own events',
      );
    }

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
      },
      orderBy: {
        createdAt: 'desc',
      },
    });
  }

  async getStats(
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

    // Only admin or event organizer can view statistics
    if (
      userRole !== UserRole.ADMIN &&
      event.organizerId !== userId
    ) {
      throw new ForbiddenException(
        'You can only view feedback statistics for your own events',
      );
    }

    const feedbacks =
      await this.prisma.feedback.findMany({
        where: {
          eventId,
        },
        select: {
          rating: true,
        },
      });

    const totalResponses = feedbacks.length;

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
      ratingDistribution[
        feedback.rating as 1 | 2 | 3 | 4 | 5
      ]++;
    }

    return {
      eventId,
      eventTitle: event.title,
      totalResponses,
      averageRating: Number(
        averageRating.toFixed(2),
      ),
      ratingDistribution,
    };
  }
}