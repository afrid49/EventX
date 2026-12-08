import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  Logger,
  UnauthorizedException,
} from '@nestjs/common';

import * as bcrypt from 'bcrypt';
import { JwtService } from '@nestjs/jwt';

import {
  createHash,
  randomBytes,
} from 'node:crypto';

import { UserRole } from '../generated/prisma/enums.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { EmailService } from '../email/email.service.js';

import { RegisterDto } from './dto/register.dto.js';

const MAX_FAILED_LOGINS = 5;
const LOCK_DURATION_MS = 15 * 60 * 1000;

const EMAIL_VERIFY_TTL_MS = 24 * 60 * 60 * 1000;
const PASSWORD_RESET_TTL_MS = 60 * 60 * 1000;

const REFRESH_TTL_MS = 30 * 24 * 60 * 60 * 1000;
const ACCESS_TOKEN_TTL = '15m';

const BCRYPT_ROUNDS = 12;
const PASSWORD_HASH_PREFIX = 'bcrypt-sha256$';

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    private readonly email: EmailService,
  ) {}

  // ---------------------------------------------------------------------------
  // General helpers
  // ---------------------------------------------------------------------------

  private generateRandomToken(): string {
    return randomBytes(32).toString('hex');
  }

  private hashToken(token: string): string {
    return createHash('sha256')
      .update(token, 'utf8')
      .digest('hex');
  }

  private getRefreshExpiry(): Date {
    return new Date(Date.now() + REFRESH_TTL_MS);
  }

  private isUniqueConstraintError(error: unknown): boolean {
    return (
      typeof error === 'object' &&
      error !== null &&
      'code' in error &&
      error.code === 'P2002'
    );
  }

  private getFrontendUrl(): string {
    const configuredUrl = process.env.FRONTEND_URL;

    if (!configuredUrl?.trim()) {
      if (process.env.NODE_ENV === 'production') {
        throw new Error(
          'FRONTEND_URL must be configured in production',
        );
      }

      return 'http://localhost:3001';
    }

    let parsedUrl: URL;

    try {
      parsedUrl = new URL(configuredUrl);
    } catch {
      throw new Error('FRONTEND_URL is invalid');
    }

    const isLocalhost =
      parsedUrl.hostname === 'localhost' ||
      parsedUrl.hostname === '127.0.0.1';

    if (
      parsedUrl.username ||
      parsedUrl.password ||
      parsedUrl.search ||
      parsedUrl.hash ||
      (process.env.NODE_ENV === 'production' &&
        parsedUrl.protocol !== 'https:') ||
      (process.env.NODE_ENV !== 'production' &&
        parsedUrl.protocol !== 'https:' &&
        !(isLocalhost && parsedUrl.protocol === 'http:'))
    ) {
      throw new Error('FRONTEND_URL is not a safe frontend URL');
    }

    return parsedUrl.origin;
  }

  private async sendEmailSafely(input: {
    to: string;
    subject: string;
    template: string;
    data: Record<string, unknown>;
  }): Promise<boolean> {
    try {
      await this.email.send(input);
      return true;
    } catch (error) {
      this.logger.error(
        `Unable to queue email template "${input.template}"`,
        error instanceof Error ? error.stack : undefined,
      );

      return false;
    }
  }

  // ---------------------------------------------------------------------------
  // Password helpers
  // ---------------------------------------------------------------------------

  private preparePassword(password: string): string {
    return createHash('sha256')
      .update('EventX-password-v1\0', 'utf8')
      .update(password, 'utf8')
      .digest('base64');
  }

  private async hashPassword(password: string): Promise<string> {
    const preparedPassword = this.preparePassword(password);

    const hash = await bcrypt.hash(
      preparedPassword,
      BCRYPT_ROUNDS,
    );

    return `${PASSWORD_HASH_PREFIX}${hash}`;
  }

  private async comparePassword(
    password: string,
    storedHash: string,
  ): Promise<boolean> {
    if (storedHash.startsWith(PASSWORD_HASH_PREFIX)) {
      const preparedPassword = this.preparePassword(password);

      return bcrypt.compare(
        preparedPassword,
        storedHash.slice(PASSWORD_HASH_PREFIX.length),
      );
    }

    // Backward compatibility with existing bcrypt hashes.
    return bcrypt.compare(password, storedHash);
  }

  // ---------------------------------------------------------------------------
  // Access token
  // ---------------------------------------------------------------------------

  private async createAccessToken(
    userId: number,
    sessionId: string,
    email: string,
    role: UserRole,
  ): Promise<string> {
    return this.jwtService.signAsync(
      {
        sub: userId,
        sid: sessionId,
        email,
        role,
      },
      {
        expiresIn: ACCESS_TOKEN_TTL,
        algorithm: 'HS256',
      },
    );
  }

  // ---------------------------------------------------------------------------
  // Session helpers
  // ---------------------------------------------------------------------------

  private async revokeSession(sessionId: string): Promise<void> {
    const now = new Date();

    await this.prisma.$transaction([
      this.prisma.session.updateMany({
        where: {
          id: sessionId,
          revokedAt: null,
        },
        data: {
          revokedAt: now,
        },
      }),

      this.prisma.refreshToken.updateMany({
        where: {
          sessionId,
          revokedAt: null,
        },
        data: {
          revokedAt: now,
        },
      }),
    ]);
  }

  // ---------------------------------------------------------------------------
  // Register
  // ---------------------------------------------------------------------------

  async register(registerDto: RegisterDto) {
    // Validate configuration before creating the account.
    const frontendUrl = this.getFrontendUrl();

    const name = registerDto.name.trim();
    const email = registerDto.email.trim().toLowerCase();
    const password = registerDto.password;

    const existingUser = await this.prisma.user.findUnique({
      where: { email },
      select: { id: true },
    });

    if (existingUser) {
      throw new ConflictException('Email is already registered');
    }

    const hashedPassword = await this.hashPassword(password);

    const rawToken = this.generateRandomToken();
    const tokenHash = this.hashToken(rawToken);

    const expiresAt = new Date(
      Date.now() + EMAIL_VERIFY_TTL_MS,
    );

    let user;

    try {
      user = await this.prisma.user.create({
        data: {
          name,
          email,
          password: hashedPassword,
          role: UserRole.PARTICIPANT,
          emailVerified: false,
          emailVerificationToken: tokenHash,
          emailVerificationExpiresAt: expiresAt,
        },
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          emailVerified: true,
        },
      });
    } catch (error) {
      if (this.isUniqueConstraintError(error)) {
        throw new ConflictException(
          'Email is already registered',
        );
      }

      throw error;
    }

    await this.sendEmailSafely({
      to: user.email,
      subject: 'Verify your EventX account',
      template: 'verify-email',
      data: {
        name: user.name,
        token: rawToken,
        verifyUrl: `${frontendUrl}/verify-email?token=${rawToken}`,
      },
    });

    // Unverified users must not receive an authenticated session.
    return {
      message:
        'Registration successful. Check your email to verify your account.',
      requiresEmailVerification: true,
      user,
      organizations: [],
    };
  }

  // ---------------------------------------------------------------------------
  // Login
  // ---------------------------------------------------------------------------

  async login(email: string, password: string) {
    const normalizedEmail = email.trim().toLowerCase();

    const user = await this.prisma.user.findUnique({
      where: {
        email: normalizedEmail,
      },
      include: {
        memberships: {
          where: {
            organization: {
              deletedAt: null,
            },
          },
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

    if (!user || user.deletedAt) {
      throw new UnauthorizedException(
        'Invalid email or password',
      );
    }

    const now = new Date();

    if (user.lockedUntil && user.lockedUntil > now) {
      throw new UnauthorizedException(
        'Account is temporarily locked. Please try again later.',
      );
    }

    const passwordValid = await this.comparePassword(
      password,
      user.password,
    );

    if (!passwordValid) {
      // Increment and evaluate the counter in one transaction.
      // The row update serializes concurrent increments for this user.
      await this.prisma.$transaction(async (tx) => {
        const updateResult = await tx.user.updateMany({
          where: {
            id: user.id,
            deletedAt: null,
          },
          data: {
            failedLoginCount: {
              increment: 1,
            },
          },
        });

        if (updateResult.count !== 1) {
          return;
        }

        const latestUser = await tx.user.findUnique({
          where: {
            id: user.id,
          },
          select: {
            failedLoginCount: true,
            lockedUntil: true,
          },
        });

        if (
          latestUser &&
          latestUser.failedLoginCount >= MAX_FAILED_LOGINS &&
          (!latestUser.lockedUntil ||
            latestUser.lockedUntil <= now)
        ) {
          await tx.user.updateMany({
            where: {
              id: user.id,
              deletedAt: null,
              failedLoginCount: {
                gte: MAX_FAILED_LOGINS,
              },
              OR: [
                { lockedUntil: null },
                { lockedUntil: { lte: now } },
              ],
            },
            data: {
              lockedUntil: new Date(
                Date.now() + LOCK_DURATION_MS,
              ),
            },
          });
        }
      });

      throw new UnauthorizedException(
        'Invalid email or password',
      );
    }

    if (!user.emailVerified) {
      throw new ForbiddenException(
        'Please verify your email address before signing in',
      );
    }

    // Recheck the lock state before allowing login.
    const loginUpdate = await this.prisma.user.updateMany({
      where: {
        id: user.id,
        deletedAt: null,
        emailVerified: true,
        OR: [
          { lockedUntil: null },
          { lockedUntil: { lte: now } },
        ],
      },
      data: {
        failedLoginCount: 0,
        lockedUntil: null,
        lastLoginAt: now,
      },
    });

    if (loginUpdate.count !== 1) {
      throw new UnauthorizedException(
        'Account is temporarily locked or unavailable',
      );
    }

    const { accessToken, refreshToken } =
      await this.issueTokens(
        user.id,
        user.email,
        user.role,
      );

    return {
      message: 'Login successful',
      accessToken,
      refreshToken,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        emailVerified: user.emailVerified,
      },
      organizations: user.memberships.map((membership) => ({
        id: membership.organization.id,
        name: membership.organization.name,
        slug: membership.organization.slug,
        logo: membership.organization.logo,
        role: membership.role,
        joinedAt: membership.joinedAt,
      })),
    };
  }

  // ---------------------------------------------------------------------------
  // Verify email
  // ---------------------------------------------------------------------------

  async verifyEmail(token: string) {
    if (
      typeof token !== 'string' ||
      token.length !== 64 ||
      !/^[a-f0-9]{64}$/i.test(token)
    ) {
      throw new BadRequestException(
        'Invalid or expired verification token',
      );
    }

    const tokenHash = this.hashToken(token);
    const now = new Date();

    const user = await this.prisma.user.findUnique({
      where: {
        emailVerificationToken: tokenHash,
      },
      select: {
        id: true,
        emailVerified: true,
        emailVerificationExpiresAt: true,
        deletedAt: true,
      },
    });

    if (!user || user.deletedAt) {
      throw new BadRequestException(
        'Invalid or expired verification token',
      );
    }

    if (user.emailVerified) {
      return {
        message: 'Email already verified',
      };
    }

    if (
      !user.emailVerificationExpiresAt ||
      user.emailVerificationExpiresAt <= now
    ) {
      throw new BadRequestException(
        'Invalid or expired verification token',
      );
    }

    const result = await this.prisma.user.updateMany({
      where: {
        id: user.id,
        emailVerified: false,
        emailVerificationToken: tokenHash,
        emailVerificationExpiresAt: {
          gt: now,
        },
        deletedAt: null,
      },
      data: {
        emailVerified: true,
        emailVerifiedAt: now,
        emailVerificationToken: null,
        emailVerificationExpiresAt: null,
      },
    });

    if (result.count !== 1) {
      const latestUser = await this.prisma.user.findUnique({
        where: {
          id: user.id,
        },
        select: {
          emailVerified: true,
        },
      });

      if (latestUser?.emailVerified) {
        return {
          message: 'Email already verified',
        };
      }

      throw new BadRequestException(
        'Invalid or expired verification token',
      );
    }

    return {
      message: 'Email verified successfully',
    };
  }

  // ---------------------------------------------------------------------------
  // Resend verification
  // ---------------------------------------------------------------------------

  async resendVerification(email: string) {
    const frontendUrl = this.getFrontendUrl();
    const normalizedEmail = email.trim().toLowerCase();

    const genericResponse = {
      message:
        'If an account exists with that email, a verification link has been sent.',
    };

    const user = await this.prisma.user.findUnique({
      where: {
        email: normalizedEmail,
      },
      select: {
        id: true,
        name: true,
        email: true,
        emailVerified: true,
        deletedAt: true,
      },
    });

    if (!user || user.deletedAt || user.emailVerified) {
      return genericResponse;
    }

    const rawToken = this.generateRandomToken();
    const tokenHash = this.hashToken(rawToken);

    const expiresAt = new Date(
      Date.now() + EMAIL_VERIFY_TTL_MS,
    );

    const result = await this.prisma.user.updateMany({
      where: {
        id: user.id,
        emailVerified: false,
        deletedAt: null,
      },
      data: {
        emailVerificationToken: tokenHash,
        emailVerificationExpiresAt: expiresAt,
      },
    });

    if (result.count !== 1) {
      return genericResponse;
    }

    await this.sendEmailSafely({
      to: user.email,
      subject: 'Verify your EventX account',
      template: 'verify-email',
      data: {
        name: user.name,
        token: rawToken,
        verifyUrl: `${frontendUrl}/verify-email?token=${rawToken}`,
      },
    });

    return genericResponse;
  }

  // ---------------------------------------------------------------------------
  // Forgot password
  // ---------------------------------------------------------------------------

  async forgotPassword(email: string) {
    const frontendUrl = this.getFrontendUrl();
    const normalizedEmail = email.trim().toLowerCase();

    const genericResponse = {
      message:
        'If an account exists with that email, a reset link has been sent.',
    };

    const user = await this.prisma.user.findUnique({
      where: {
        email: normalizedEmail,
      },
      select: {
        id: true,
        name: true,
        email: true,
        deletedAt: true,
      },
    });

    if (!user || user.deletedAt) {
      return genericResponse;
    }

    const rawToken = this.generateRandomToken();
    const tokenHash = this.hashToken(rawToken);

    const expiresAt = new Date(
      Date.now() + PASSWORD_RESET_TTL_MS,
    );

    await this.prisma.user.updateMany({
      where: {
        id: user.id,
        deletedAt: null,
      },
      data: {
        passwordResetToken: tokenHash,
        passwordResetExpiresAt: expiresAt,
      },
    });

    await this.sendEmailSafely({
      to: user.email,
      subject: 'Reset your EventX password',
      template: 'password-reset',
      data: {
        name: user.name,
        token: rawToken,
        resetUrl: `${frontendUrl}/reset-password?token=${rawToken}`,
      },
    });

    return genericResponse;
  }

  // ---------------------------------------------------------------------------
  // Reset password
  // ---------------------------------------------------------------------------

  async resetPassword(
    token: string,
    newPassword: string,
  ) {
    if (
      typeof token !== 'string' ||
      token.length !== 64 ||
      !/^[a-f0-9]{64}$/i.test(token)
    ) {
      throw new BadRequestException(
        'Invalid or expired reset token',
      );
    }

    const tokenHash = this.hashToken(token);
    const now = new Date();

    const user = await this.prisma.user.findUnique({
      where: {
        passwordResetToken: tokenHash,
      },
      select: {
        id: true,
        passwordResetExpiresAt: true,
        deletedAt: true,
      },
    });

    if (
      !user ||
      user.deletedAt ||
      !user.passwordResetExpiresAt ||
      user.passwordResetExpiresAt <= now
    ) {
      throw new BadRequestException(
        'Invalid or expired reset token',
      );
    }

    const hashedPassword = await this.hashPassword(newPassword);

    await this.prisma.$transaction(async (tx) => {
      const result = await tx.user.updateMany({
        where: {
          id: user.id,
          passwordResetToken: tokenHash,
          passwordResetExpiresAt: {
            gt: now,
          },
          deletedAt: null,
        },
        data: {
          password: hashedPassword,
          passwordResetToken: null,
          passwordResetExpiresAt: null,
          failedLoginCount: 0,
          lockedUntil: null,
        },
      });

      if (result.count !== 1) {
        throw new BadRequestException(
          'Invalid or expired reset token',
        );
      }

      await tx.session.updateMany({
        where: {
          userId: user.id,
          revokedAt: null,
        },
        data: {
          revokedAt: now,
        },
      });

      await tx.refreshToken.updateMany({
        where: {
          session: {
            userId: user.id,
          },
          revokedAt: null,
        },
        data: {
          revokedAt: now,
        },
      });
    });

    return {
      message:
        'Password reset successful. Please sign in with your new password.',
    };
  }

  // ---------------------------------------------------------------------------
  // Refresh token
  // ---------------------------------------------------------------------------

  async refresh(refreshToken: string) {
    if (
      typeof refreshToken !== 'string' ||
      refreshToken.length !== 96 ||
      !/^[a-f0-9]{96}$/i.test(refreshToken)
    ) {
      throw new UnauthorizedException(
        'Invalid refresh token',
      );
    }

    const tokenHash = this.hashToken(refreshToken);
    const now = new Date();

    const storedToken =
      await this.prisma.refreshToken.findUnique({
        where: {
          tokenHash,
        },
        include: {
          session: {
            include: {
              user: true,
            },
          },
        },
      });

    if (!storedToken) {
      throw new UnauthorizedException(
        'Invalid refresh token',
      );
    }

    const session = storedToken.session;
    const user = session.user;

    if (storedToken.usedAt) {
      await this.revokeSession(session.id);

      throw new UnauthorizedException(
        'Refresh token reuse detected. Please log in again.',
      );
    }

    if (
      storedToken.revokedAt ||
      storedToken.expiresAt <= now ||
      session.revokedAt ||
      session.expiresAt <= now
    ) {
      throw new UnauthorizedException(
        'Refresh token has expired or been revoked',
      );
    }

    if (user.deletedAt) {
      await this.revokeSession(session.id);

      throw new UnauthorizedException(
        'Account is no longer active',
      );
    }

    if (!user.emailVerified) {
      await this.revokeSession(session.id);

      throw new UnauthorizedException(
        'Email verification is required',
      );
    }

    if (user.lockedUntil && user.lockedUntil > now) {
      await this.revokeSession(session.id);

      throw new UnauthorizedException(
        'Account is temporarily locked',
      );
    }

    const newRefreshToken = randomBytes(48).toString('hex');
    const newTokenHash = this.hashToken(newRefreshToken);
    const newExpiresAt = this.getRefreshExpiry();

    // Sign before consuming the existing refresh token.
    // If signing fails, the old refresh token remains usable.
    const accessToken = await this.createAccessToken(
      user.id,
      session.id,
      user.email,
      user.role,
    );

    const rotationResult = await this.prisma.$transaction(
      async (tx) => {
        const sessionClaim = await tx.session.updateMany({
          where: {
            id: session.id,
            userId: user.id,
            revokedAt: null,
            expiresAt: {
              gt: now,
            },
          },
          data: {
            lastUsedAt: now,
          },
        });

        if (sessionClaim.count !== 1) {
          return false;
        }

        const tokenClaim = await tx.refreshToken.updateMany({
          where: {
            id: storedToken.id,
            sessionId: session.id,
            usedAt: null,
            revokedAt: null,
            expiresAt: {
              gt: now,
            },
          },
          data: {
            usedAt: now,
            replacedByTokenHash: newTokenHash,
          },
        });

        if (tokenClaim.count !== 1) {
          return false;
        }

        await tx.refreshToken.create({
          data: {
            sessionId: session.id,
            tokenHash: newTokenHash,
            expiresAt: newExpiresAt,
          },
        });

        await tx.session.update({
          where: {
            id: session.id,
          },
          data: {
            expiresAt: newExpiresAt,
          },
        });

        return true;
      },
    );

    if (!rotationResult) {
      const latestToken =
        await this.prisma.refreshToken.findUnique({
          where: {
            id: storedToken.id,
          },
          select: {
            usedAt: true,
            revokedAt: true,
          },
        });

      if (latestToken?.usedAt) {
        await this.revokeSession(session.id);

        throw new UnauthorizedException(
          'Refresh token reuse detected. Please log in again.',
        );
      }

      throw new UnauthorizedException(
        'Refresh token is no longer valid',
      );
    }

    return {
      accessToken,
      refreshToken: newRefreshToken,
    };
  }

  // ---------------------------------------------------------------------------
  // Logout
  // ---------------------------------------------------------------------------

  async logout(refreshToken: string) {
    if (
      typeof refreshToken !== 'string' ||
      refreshToken.length !== 96 ||
      !/^[a-f0-9]{96}$/i.test(refreshToken)
    ) {
      return {
        message: 'Logged out',
      };
    }

    const tokenHash = this.hashToken(refreshToken);

    const storedToken =
      await this.prisma.refreshToken.findUnique({
        where: {
          tokenHash,
        },
        select: {
          sessionId: true,
        },
      });

    if (storedToken) {
      await this.revokeSession(storedToken.sessionId);
    }

    return {
      message: 'Logged out',
    };
  }

  // ---------------------------------------------------------------------------
  // Logout all sessions
  // ---------------------------------------------------------------------------

  async logoutAll(userId: number) {
    const now = new Date();

    await this.prisma.$transaction([
      this.prisma.session.updateMany({
        where: {
          userId,
          revokedAt: null,
        },
        data: {
          revokedAt: now,
        },
      }),

      this.prisma.refreshToken.updateMany({
        where: {
          session: {
            userId,
          },
          revokedAt: null,
        },
        data: {
          revokedAt: now,
        },
      }),
    ]);

    return {
      message: 'All sessions have been logged out',
    };
  }

  // ---------------------------------------------------------------------------
  // Issue tokens
  // ---------------------------------------------------------------------------

  private async issueTokens(
    userId: number,
    email: string,
    role: UserRole,
  ) {
    const refreshToken = randomBytes(48).toString('hex');
    const tokenHash = this.hashToken(refreshToken);
    const expiresAt = this.getRefreshExpiry();

    const session = await this.prisma.session.create({
      data: {
        userId,
        expiresAt,
        refreshTokens: {
          create: {
            tokenHash,
            expiresAt,
          },
        },
      },
      select: {
        id: true,
      },
    });

    try {
      const accessToken = await this.createAccessToken(
        userId,
        session.id,
        email,
        role,
      );

      return {
        accessToken,
        refreshToken,
      };
    } catch (error) {
      await this.revokeSession(session.id);
      throw error;
    }
  }
}