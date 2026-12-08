
import { Module } from '@nestjs/common';

import { PrismaModule } from '../prisma/prisma.module.js';
import { CloudinaryModule } from '../cloudinary/cloudinary.module.js';

import { OrganizationsController } from './organizations.controller.js';
import { OrganizationsService } from './organizations.service.js';

@Module({
  imports: [
    PrismaModule,
    CloudinaryModule,
  ],
  controllers: [
    OrganizationsController,
  ],
  providers: [
    OrganizationsService,
  ],
  exports: [
    OrganizationsService,
  ],
})
export class OrganizationsModule {}
