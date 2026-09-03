import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { PrismaModule } from './prisma/prisma.module.js';
import { AuthModule } from './auth/auth.module.js';
import { EventsModule } from './events/events.module.js';
import { RegistrationsModule } from './registrations/registrations.module.js';
import { FeedbackModule } from './feedback/feedback.module.js';
import { CertificatesModule } from './certificates/certificates.module.js';
@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    PrismaModule,
    AuthModule,
    EventsModule,
    RegistrationsModule,
    FeedbackModule,
    CertificatesModule,
  ],
})
export class AppModule {}