import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { EventStatus, UserRole } from '../generated/prisma/enums.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateEventDto } from './dto/create-event.dto.js';

@Injectable()
export class EventsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(createEventDto: CreateEventDto, organizerId: number) {
    return this.prisma.event.create({
      data: {
        title: createEventDto.title,
        description: createEventDto.description,
        location: createEventDto.location,
        image: createEventDto.image,
        startDate: new Date(createEventDto.startDate),
        endDate: new Date(createEventDto.endDate),
        organizerId,
        status: EventStatus.DRAFT,
      },
    });
  }

  async findAll() {
    return this.prisma.event.findMany({
      where: {
        status: EventStatus.PUBLISHED,
      },
      include: {
        organizer: {
          select: {
            id: true,
            name: true,
          },
        },
      },
      orderBy: {
        startDate: 'asc',
      },
    });
  }

  async findOne(id: number) {
    const event = await this.prisma.event.findUnique({
      where: { id },
      include: {
        organizer: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
        _count: {
          select: {
            registrations: true,
          },
        },
      },
    });

    if (!event) {
      throw new NotFoundException('Event not found');
    }

    return event;
  }

  async publish(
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

    // Organizer can only publish their own event.
    if (
      userRole !== UserRole.ADMIN &&
      event.organizerId !== userId
    ) {
      throw new ForbiddenException(
        'You can only publish your own events',
      );
    }

    if (event.status === EventStatus.PUBLISHED) {
      return event;
    }

    return this.prisma.event.update({
      where: {
        id: eventId,
      },
      data: {
        status: EventStatus.PUBLISHED,
      },
    });
  }
  async findMyEvents(organizerId: number) {
  return this.prisma.event.findMany({
    where: {
      organizerId,
    },
    include: {
      _count: {
        select: {
          registrations: true,
        },
      },
    },
    orderBy: {
      startDate: 'asc',
    },
  });
}
}
