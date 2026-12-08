
import { Module } from '@nestjs/common';

import { EventsController } from './events.controller.js';
import { EventsService } from './events.service.js';
import { EventLifecycleService } from './event-lifecycle.service.js';

import { CloudinaryModule } from '../cloudinary/cloudinary.module.js';

@Module({
  imports: [CloudinaryModule],
  controllers: [EventsController],
  providers: [
    EventsService,
    EventLifecycleService,
  ],
})
export class EventsModule {}
