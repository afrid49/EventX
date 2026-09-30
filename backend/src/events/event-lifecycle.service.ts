import {
  Injectable,
  Logger,
  OnModuleInit,
} from '@nestjs/common';

import {
  EventStatus,
} from '../generated/prisma/enums.js';

import { PrismaService } from '../prisma/prisma.service.js';

import {
  Cron,
  CronExpression,
} from '@nestjs/schedule';

@Injectable()
export class EventLifecycleService
  implements OnModuleInit
{
  private readonly logger =
    new Logger(EventLifecycleService.name);

  constructor(
    private readonly prisma: PrismaService,
  ) {}

  async onModuleInit() {
    await this.updateEventStatuses();
  }

  @Cron(CronExpression.EVERY_MINUTE)
  async updateEventStatuses() {
    const now = new Date();

    try {
      const ongoingResult =
        await this.prisma.event.updateMany({
          where: {
            status: EventStatus.PUBLISHED,

            startDate: {
              lte: now,
            },

            endDate: {
              gt: now,
            },
          },

          data: {
            status: EventStatus.ONGOING,
          },
        });

      const completedResult =
        await this.prisma.event.updateMany({
          where: {
            status: {
              in: [
                EventStatus.PUBLISHED,
                EventStatus.ONGOING,
              ],
            },

            endDate: {
              lte: now,
            },
          },

          data: {
            status: EventStatus.COMPLETED,
          },
        });

      if (
        ongoingResult.count > 0 ||
        completedResult.count > 0
      ) {
        this.logger.log(
          `Event lifecycle updated: ${ongoingResult.count} event(s) started, ${completedResult.count} event(s) completed`,
        );
      }
    } catch (error) {
      this.logger.error(
        'Failed to update event statuses',
        error instanceof Error
          ? error.stack
          : String(error),
      );
    }
  }
}
