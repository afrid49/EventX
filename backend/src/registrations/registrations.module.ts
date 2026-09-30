import { Module } from '@nestjs/common';

import { RegistrationsController } from './registrations.controller.js';
import { RegistrationsService } from './registrations.service.js';

import { PrismaModule } from '../prisma/prisma.module.js';

@Module({
  imports: [PrismaModule],
  controllers: [RegistrationsController],
  providers: [RegistrationsService],
})
export class RegistrationsModule {}
