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

import { EventsService } from './events.service.js';

import { CreateEventDto } from './dto/create-event.dto.js';
import { UpdateEventDto } from './dto/update-event.dto.js';

import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { UserRole } from '../generated/prisma/enums.js';

interface AuthenticatedRequest {
  user: {
    id: number;
    email: string;
    role: UserRole;
  };
}

@Controller('events')
export class EventsController {
  constructor(
    private readonly eventsService: EventsService,
  ) {}

  // ============================================
  // GET MY EVENTS
  // ============================================

  @Get('my')
  @UseGuards(JwtAuthGuard)
  findMyEvents(
    @Request() req: AuthenticatedRequest,
  ) {
    return this.eventsService.findMyEvents(
      req.user.id,
      req.user.role,
    );
  }

  // ============================================
  // CREATE EVENT
  // ============================================

  @Post()
  @UseGuards(JwtAuthGuard)
  create(
    @Body() createEventDto: CreateEventDto,
    @Request() req: AuthenticatedRequest,
  ) {
    return this.eventsService.create(
      createEventDto,
      req.user.id,
      req.user.role,
    );
  }

  // ============================================
  // UPDATE EVENT
  // ============================================

  @Patch(':id')
  @UseGuards(JwtAuthGuard)
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() updateEventDto: UpdateEventDto,
    @Request() req: AuthenticatedRequest,
  ) {
    return this.eventsService.update(
      id,
      updateEventDto,
      req.user.id,
      req.user.role,
    );
  }

  // ============================================
  // PUBLISH EVENT
  // ============================================

  @Patch(':id/publish')
  @UseGuards(JwtAuthGuard)
  publish(
    @Param('id', ParseIntPipe) id: number,
    @Request() req: AuthenticatedRequest,
  ) {
    return this.eventsService.publish(
      id,
      req.user.id,
      req.user.role,
    );
  }

  // ============================================
  // CANCEL EVENT
  // ============================================

  @Patch(':id/cancel')
  @UseGuards(JwtAuthGuard)
  cancel(
    @Param('id', ParseIntPipe) id: number,
    @Request() req: AuthenticatedRequest,
  ) {
    return this.eventsService.cancel(
      id,
      req.user.id,
      req.user.role,
    );
  }

  // ============================================
  // DELETE EVENT
  // ============================================

  @Delete(':id')
  @UseGuards(JwtAuthGuard)
  remove(
    @Param('id', ParseIntPipe) id: number,
    @Request() req: AuthenticatedRequest,
  ) {
    return this.eventsService.remove(
      id,
      req.user.id,
      req.user.role,
    );
  }

  // ============================================
  // GET ALL PUBLIC EVENTS
  // ============================================

  @Get()
  findAll() {
    return this.eventsService.findAll();
  }

  // ============================================
  // GET SINGLE PUBLIC EVENT
  // ============================================

  @Get(':id')
  findOne(
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.eventsService.findOne(id);
  }
}
