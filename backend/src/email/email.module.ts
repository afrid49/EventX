
import { Global, Module } from '@nestjs/common';

import { PrismaModule } from '../prisma/prisma.module.js';
import { EmailService } from './email.service.js';
import { EmailProcessor } from './email.processor.js';

@Global()
@Module({
  imports: [PrismaModule],
  providers: [EmailService, EmailProcessor],
  exports: [EmailService],
})
export class EmailModule {}
