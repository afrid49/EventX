import {
  Global,
  Module,
} from '@nestjs/common';

import {
  JwtModule,
} from '@nestjs/jwt';

import {
  PassportModule,
} from '@nestjs/passport';

import {
  ConfigModule,
  ConfigService,
} from '@nestjs/config';

import { AuthController } from './auth.controller.js';
import { AuthService } from './auth.service.js';

import { JwtStrategy } from './strategies/jwt.strategy.js';
import { AuthorizationService } from './authorization.service.js';
import { RolesGuard } from './guards/roles.guard.js';
import {
  OrganizationRolesGuard,
} from './guards/organization-roles.guard.js';

import { PrismaModule } from '../prisma/prisma.module.js';

@Global()
@Module({
  imports: [
    ConfigModule,

    PrismaModule,

    PassportModule.register({
      defaultStrategy: 'jwt',
    }),

    JwtModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],

      useFactory: (
        configService: ConfigService,
      ) => {
        const jwtSecret =
          configService.get<string>(
            'JWT_SECRET',
          );

        if (!jwtSecret) {
          throw new Error(
            'JWT_SECRET is not configured',
          );
        }

        return {
          secret: jwtSecret,

          signOptions: {
            expiresIn: '7d',
          },
        };
      },
    }),
  ],

  controllers: [
    AuthController,
  ],

  providers: [
    AuthService,
    AuthorizationService,
    JwtStrategy,
    RolesGuard,
    OrganizationRolesGuard,
  ],

  exports: [
    AuthService,
    AuthorizationService,
    JwtModule,
    PassportModule,
    RolesGuard,
    OrganizationRolesGuard,
  ],
})
export class AuthModule {}
