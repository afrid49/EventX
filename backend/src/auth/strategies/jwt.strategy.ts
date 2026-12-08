
import {
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';

import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';

import {
  ExtractJwt,
  Strategy,
} from 'passport-jwt';

import { UserRole } from '../../generated/prisma/enums.js';
import { PrismaService } from '../../prisma/prisma.service.js';

interface JwtPayload {
  sub: number;
  sid: string;
  email: string;
  role: UserRole;
  iat: number;
  exp: number;
}

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    configService: ConfigService,
    private readonly prisma: PrismaService,
  ) {
    const jwtSecret = configService.get<string>('JWT_SECRET');

    if (!jwtSecret || jwtSecret.length < 32) {
      throw new Error(
        'JWT_SECRET must contain at least 32 characters',
      );
    }

    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: jwtSecret,
      algorithms: ['HS256'],
    });
  }

  async validate(payload: JwtPayload) {
    const now = Math.floor(Date.now() / 1000);

    if (
      !payload ||
      typeof payload !== 'object' ||
      !Number.isSafeInteger(payload.sub) ||
      payload.sub <= 0 ||
      typeof payload.sid !== 'string' ||
      payload.sid.length === 0 ||
      payload.sid.length > 128 ||
      typeof payload.email !== 'string' ||
      payload.email.length === 0 ||
      payload.email.length > 254 ||
      !Object.values(UserRole).includes(payload.role) ||
      !Number.isSafeInteger(payload.iat) ||
      !Number.isSafeInteger(payload.exp) ||
      payload.iat <= 0 ||
      payload.exp <= payload.iat ||
      payload.iat > now ||
      payload.exp <= now
    ) {
      throw new UnauthorizedException(
        'Invalid authentication token',
      );
    }

    const currentDate = new Date();

    const session = await this.prisma.session.findFirst({
      where: {
        id: payload.sid,
        userId: payload.sub,
        revokedAt: null,
        expiresAt: {
          gt: currentDate,
        },
      },
      select: {
        id: true,
      },
    });

    if (!session) {
      throw new UnauthorizedException(
        'Session is invalid or has expired',
      );
    }

    const user = await this.prisma.user.findFirst({
      where: {
        id: payload.sub,
        deletedAt: null,
      },
      select: {
        id: true,
        email: true,
        role: true,
        emailVerified: true,
        lockedUntil: true,
      },
    });

    if (!user) {
      throw new UnauthorizedException(
        'Account is no longer active',
      );
    }

    if (
      user.email !== payload.email ||
      user.role !== payload.role
    ) {
      throw new UnauthorizedException(
        'Authentication token is no longer valid',
      );
    }

    if (!user.emailVerified) {
      throw new UnauthorizedException(
        'Please verify your email address first',
      );
    }

    if (user.lockedUntil && user.lockedUntil > currentDate) {
      throw new UnauthorizedException(
        'Account is temporarily locked',
      );
    }

    return {
      id: user.id,
      email: user.email,
      role: user.role,
      sessionId: session.id,
    };
  }
}
