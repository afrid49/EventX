import {
  Injectable,
  Logger,
  OnModuleInit,
} from '@nestjs/common';

import { Cron, CronExpression } from '@nestjs/schedule';

import {
  EventStatus,
} from '../generated/prisma/enums.js';

import { PrismaService } from '../prisma/prisma.service.js';

@Injectable()
export class EventLifecycleService implements OnModuleInit {
  private readonly logger = new Logger(
    EventLifecycleService.name,
  );

  constructor(private readonly prisma: PrismaService) {}

  async onModuleInit() {
    await this.updateEventStatuses();
  }

  @Cron(CronExpression.EVERY_MINUTE)
  async updateEventStatuses() {
    const now = new Date();

    try {
      const ongoingResult = await this.prisma.event.updateMany({
        where: {
          deletedAt: null,
          status: EventStatus.PUBLISHED,
          startDate: { lte: now },
          endDate: { gt: now },
        },
        data: { status: EventStatus.ONGOING },
      });

      const completedResult = await this.prisma.event.updateMany({
        where: {
          deletedAt: null,
          status: {
            in: [EventStatus.PUBLISHED, EventStatus.ONGOING],
          },
          endDate: { lte: now },
        },
        data: { status: EventStatus.COMPLETED },
      });

      if (
        ongoingResult.count > 0 ||
        completedResult.count > 0
      ) {
        this.logger.log(
          `Event lifecycle updated: ${ongoingResult.count} started, ${completedResult.count} completed`,
        );
      }
    } catch (error) {
      this.logger.error(
        'Failed to update event statuses',
        error instanceof Error ? error.stack : String(error),
      );
    }
  }
}
