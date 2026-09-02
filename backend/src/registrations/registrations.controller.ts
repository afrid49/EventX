import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Request,
  UseGuards,
} from '@nestjs/common';
import { CheckInDto } from './dto/check-in.dto.js';

import { RegistrationsService } from './registrations.service.js';

import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';

import { UserRole } from '../generated/prisma/enums.js';

@Controller('registrations')
@UseGuards(JwtAuthGuard)
export class RegistrationsController {
  constructor(
    private readonly registrationsService: RegistrationsService,
  ) {}

  @Post('events/:eventId')
  register(
    @Param('eventId', ParseIntPipe) eventId: number,
    @Request()
    req: {
      user: {
        id: number;
      };
    },
  ) {
    return this.registrationsService.register(
      req.user.id,
      eventId,
    );
  }

  @Delete('events/:eventId')
  cancel(
    @Param('eventId', ParseIntPipe) eventId: number,
    @Request()
    req: {
      user: {
        id: number;
      };
    },
  ) {
    return this.registrationsService.cancel(
      req.user.id,
      eventId,
    );
  }

  @Get('my')
  getMyRegistrations(
    @Request()
    req: {
      user: {
        id: number;
      };
    },
  ) {
    return this.registrationsService.getMyRegistrations(
      req.user.id,
    );
  }

  @Get('events/:eventId')
  getEventRegistrations(
    @Param('eventId', ParseIntPipe) eventId: number,
    @Request()
    req: {
      user: {
        id: number;
        role: UserRole;
      };
    },
  ) {
    return this.registrationsService.getEventRegistrations(
      eventId,
      req.user.id,
      req.user.role,
    );
  }

  @Get('events/:eventId/stats')
  getEventRegistrationStats(
    @Param('eventId', ParseIntPipe) eventId: number,
    @Request()
    req: {
      user: {
        id: number;
        role: UserRole;
      };
    },
  ) {
    return this.registrationsService.getEventRegistrationStats(
      eventId,
      req.user.id,
      req.user.role,
    );
  }

  @Patch(':registrationId/attend')
  markAsAttended(
    @Param('registrationId', ParseIntPipe) registrationId: number,
    @Request()
    req: {
      user: {
        id: number;
        role: UserRole;
      };
    },
  ) {
    return this.registrationsService.markAsAttended(
      registrationId,
      req.user.id,
      req.user.role,
    );
  }
  @Post('check-in')
checkIn(
  @Body() checkInDto: CheckInDto,
  @Request()
  req: {
    user: {
      id: number;
      role: UserRole;
    };
  },
) {
  return this.registrationsService.checkIn(
    checkInDto.token,
    req.user.id,
    req.user.role,
  );
}
}