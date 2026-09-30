import { Module } from '@nestjs/common';

import { EventsController } from './events.controller.js';
import { EventsService } from './events.service.js';
import { EventLifecycleService } from './event-lifecycle.service.js';

@Module({
  controllers: [
    EventsController,
  ],

  providers: [
    EventsService,
    EventLifecycleService,
  ],
})
export class EventsModule {}
