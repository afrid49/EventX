import {
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';

import * as bcrypt from 'bcrypt';
import { JwtService } from '@nestjs/jwt';

import { UserRole } from '../generated/prisma/enums.js';
import { PrismaService } from '../prisma/prisma.service.js';

import { RegisterDto } from './dto/register.dto.js';

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
  ) {}

  // ============================================
  // REGISTER
  // ============================================

  async register(
    registerDto: RegisterDto,
  ) {
    const name = registerDto.name.trim();

    const email = registerDto.email
      .trim()
      .toLowerCase();

    const password = registerDto.password;

    const existingUser =
      await this.prisma.user.findUnique({
        where: {
          email,
        },
      });

    if (existingUser) {
      throw new ConflictException(
        'Email is already registered',
      );
    }

    const hashedPassword =
      await bcrypt.hash(password, 10);

    const user =
      await this.prisma.user.create({
        data: {
          name,
          email,
          password: hashedPassword,
          role: UserRole.PARTICIPANT,
        },
      });

    const accessToken =
      await this.generateToken(
        user.id,
        user.email,
        user.role,
      );

    return {
      message: 'Registration successful',

      accessToken,

      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      },

      organizations: [],
    };
  }

  // ============================================
  // LOGIN
  // ============================================

  async login(
    email: string,
    password: string,
  ) {
    const normalizedEmail =
      email.trim().toLowerCase();

    const user =
      await this.prisma.user.findUnique({
        where: {
          email: normalizedEmail,
        },

        include: {
          memberships: {
            include: {
              organization: {
                select: {
                  id: true,
                  name: true,
                  slug: true,
                  logo: true,
                },
              },
            },

            orderBy: {
              joinedAt: 'asc',
            },
          },
        },
      });

    if (!user) {
      throw new UnauthorizedException(
        'Invalid email or password',
      );
    }

    const passwordValid =
      await bcrypt.compare(
        password,
        user.password,
      );

    if (!passwordValid) {
      throw new UnauthorizedException(
        'Invalid email or password',
      );
    }

    const accessToken =
      await this.generateToken(
        user.id,
        user.email,
        user.role,
      );

    return {
      message: 'Login successful',

      accessToken,

      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      },

      organizations:
        user.memberships.map(
          (membership) => ({
            id: membership.organization.id,
            name: membership.organization.name,
            slug: membership.organization.slug,
            logo: membership.organization.logo,
            role: membership.role,
            joinedAt: membership.joinedAt,
          }),
        ),
    };
  }

  // ============================================
  // JWT TOKEN
  // ============================================

  private async generateToken(
    userId: number,
    email: string,
    role: UserRole,
  ) {
    return this.jwtService.signAsync({
      sub: userId,
      email,
      role,
    });
  }
}
