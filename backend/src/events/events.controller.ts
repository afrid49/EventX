
import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Request,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';

import { FileInterceptor } from '@nestjs/platform-express';
import { memoryStorage } from 'multer';

import { EventsService } from './events.service.js';

import { CreateEventDto } from './dto/create-event.dto.js';
import { UpdateEventDto } from './dto/update-event.dto.js';

import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { OptionalJwtAuthGuard } from '../auth/guards/optional-jwt-auth.guard.js';

import { UserRole } from '../generated/prisma/enums.js';

interface AuthenticatedRequest {
  user: {
    id: number;
    email: string;
    role: UserRole;
  };
}

interface OptionalAuthenticatedRequest {
  user?: {
    id: number;
    email: string;
    role: UserRole;
    sessionId: string;
  } | null;
}

const EventImageInterceptor = FileInterceptor('imageFile', {
  storage: memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024,
    files: 1,
  },
  fileFilter: (_request, file, callback) => {
    const allowedTypes = [
      'image/jpeg',
      'image/png',
      'image/webp',
    ];

    if (!allowedTypes.includes(file.mimetype)) {
      return callback(
        new BadRequestException(
          'Only JPEG, PNG, and WebP images are allowed.',
        ),
        false,
      );
    }

    callback(null, true);
  },
});

@Controller('events')
export class EventsController {
  constructor(
    private readonly eventsService: EventsService,
  ) {}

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

  @Post()
  @UseGuards(JwtAuthGuard)
  @UseInterceptors(EventImageInterceptor)
  create(
    @Body() createEventDto: CreateEventDto,
    @UploadedFile() imageFile: Express.Multer.File | undefined,
    @Request() req: AuthenticatedRequest,
  ) {
    return this.eventsService.create(
      createEventDto,
      req.user.id,
      req.user.role,
      imageFile,
    );
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard)
  @UseInterceptors(EventImageInterceptor)
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() updateEventDto: UpdateEventDto,
    @UploadedFile() imageFile: Express.Multer.File | undefined,
    @Request() req: AuthenticatedRequest,
  ) {
    return this.eventsService.update(
      id,
      updateEventDto,
      req.user.id,
      req.user.role,
      imageFile,
    );
  }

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

  @Get()
  findAll() {
    return this.eventsService.findAll();
  }

  @Get(':id')
  @UseGuards(OptionalJwtAuthGuard)
  findOne(
    @Param('id', ParseIntPipe) id: number,
    @Request() req: OptionalAuthenticatedRequest,
  ) {
    return this.eventsService.findOne(
      id,
      req.user
        ? {
            id: req.user.id,
            role: req.user.role,
          }
        : undefined,
    );
  }
}
