import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Post,
  Request,
  UseGuards,
} from '@nestjs/common';

import { FeedbackService } from './feedback.service.js';
import { CreateFeedbackDto } from './dto/create-feedback.dto.js';

import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { UserRole } from '../generated/prisma/enums.js';

@Controller('feedback')
@UseGuards(JwtAuthGuard)
export class FeedbackController {
  constructor(
    private readonly feedbackService: FeedbackService,
  ) {}

  @Post('events/:eventId')
  create(
    @Param('eventId', ParseIntPipe) eventId: number,
    @Body() dto: CreateFeedbackDto,
    @Request()
    req: {
      user: {
        id: number;
        role: UserRole;
      };
    },
  ) {
    return this.feedbackService.create(
      eventId,
      req.user.id,
      dto,
    );
  }

  @Get('events/:eventId/my')
  getMyFeedback(
    @Param('eventId', ParseIntPipe) eventId: number,
    @Request()
    req: {
      user: {
        id: number;
      };
    },
  ) {
    return this.feedbackService.getMyFeedback(
      eventId,
      req.user.id,
    );
  }

  @Get('events/:eventId/stats')
  getStats(
    @Param('eventId', ParseIntPipe) eventId: number,
    @Request()
    req: {
      user: {
        id: number;
        role: UserRole;
      };
    },
  ) {
    return this.feedbackService.getStats(
      eventId,
      req.user.id,
      req.user.role,
    );
  }

  @Get('events/:eventId')
  getEventFeedback(
    @Param('eventId', ParseIntPipe) eventId: number,
    @Request()
    req: {
      user: {
        id: number;
        role: UserRole;
      };
    },
  ) {
    return this.feedbackService.getEventFeedback(
      eventId,
      req.user.id,
      req.user.role,
    );
  }
}
