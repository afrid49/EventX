import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Request,
  UseGuards,
} from '@nestjs/common';

import { EventsService } from './events.service.js';
import { CreateEventDto } from './dto/create-event.dto.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import { UserRole } from '../generated/prisma/enums.js';

@Controller('events')
export class EventsController {
  constructor(private readonly eventsService: EventsService) {}

  @Get('my')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ORGANIZER, UserRole.ADMIN)
  findMyEvents(
    @Request()
    req: {
      user: {
        id: number;
        email: string;
        role: UserRole;
      };
    },
  ) {
    return this.eventsService.findMyEvents(req.user.id);
  }

  @Patch(':id/publish')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ORGANIZER, UserRole.ADMIN)
  publish(
    @Param('id', ParseIntPipe) id: number,
    @Request()
    req: {
      user: {
        id: number;
        email: string;
        role: UserRole;
      };
    },
  ) {
    return this.eventsService.publish(
      id,
      req.user.id,
      req.user.role,
    );
  }

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ORGANIZER, UserRole.ADMIN)
  create(
    @Body() createEventDto: CreateEventDto,
    @Request()
    req: {
      user: {
        id: number;
        email: string;
        role: UserRole;
      };
    },
  ) {
    return this.eventsService.create(
      createEventDto,
      req.user.id,
    );
  }

  @Get()
  findAll() {
    return this.eventsService.findAll();
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.eventsService.findOne(id);
  }
}