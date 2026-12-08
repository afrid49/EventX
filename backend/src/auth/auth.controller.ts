import {
  Body,
  Controller,
  Post,
  Req,
  Res,
  UnauthorizedException,
} from '@nestjs/common';

import type { Request, Response } from 'express';
import type { CookieOptions } from 'express';

import { Throttle } from '@nestjs/throttler';

import { AuthService } from './auth.service.js';

import { RegisterDto } from './dto/register.dto.js';
import { LoginDto } from './dto/login.dto.js';
import { ForgotPasswordDto } from './dto/forgot-password.dto.js';
import { ResetPasswordDto } from './dto/reset-password.dto.js';
import { VerifyEmailDto } from './dto/verify-email.dto.js';
import { ResendVerificationDto } from './dto/resend-verification.dto.js';

const REFRESH_COOKIE_NAME = 'eventx_refresh';
const REFRESH_COOKIE_MAX_AGE = 30 * 24 * 60 * 60 * 1000;

type SameSiteOption = 'strict' | 'lax' | 'none';

@Controller('auth')
export class AuthController {
  private readonly isProduction =
    process.env.NODE_ENV === 'production';

  private readonly allowedOrigins: Set<string>;

  private readonly sameSite: SameSiteOption;

  private readonly cookieDomain?: string;

  constructor(
    private readonly authService: AuthService,
  ) {
    this.allowedOrigins = this.loadAllowedOrigins();

    const sameSite = (
      process.env.COOKIE_SAME_SITE ?? 'lax'
    ).toLowerCase();

    if (
      sameSite !== 'strict' &&
      sameSite !== 'lax' &&
      sameSite !== 'none'
    ) {
      throw new Error(
        'COOKIE_SAME_SITE must be strict, lax, or none',
      );
    }

    if (sameSite === 'none' && !this.isProduction) {
      throw new Error(
        'COOKIE_SAME_SITE=none requires production HTTPS',
      );
    }

    this.sameSite = sameSite;

    this.cookieDomain =
      process.env.COOKIE_DOMAIN?.trim() || undefined;

    if (this.cookieDomain) {
      if (
        this.cookieDomain.includes('/') ||
        this.cookieDomain.includes(':') ||
        this.cookieDomain.includes(' ') ||
        this.cookieDomain.startsWith('.')
      ) {
        throw new Error('COOKIE_DOMAIN is invalid');
      }
    }
  }

  // ---------------------------------------------------------------------------
  // Configuration
  // ---------------------------------------------------------------------------

  private loadAllowedOrigins(): Set<string> {
    const configuredOrigins =
      process.env.FRONTEND_ORIGINS ??
      process.env.FRONTEND_URL ??
      (this.isProduction ? '' : 'http://localhost:3001');

    const origins = configuredOrigins
      .split(',')
      .map((value) => value.trim())
      .filter(Boolean);

    if (origins.length === 0) {
      throw new Error(
        'FRONTEND_ORIGINS must be configured',
      );
    }

    const allowedOrigins = new Set<string>();

    for (const value of origins) {
      let url: URL;

      try {
        url = new URL(value);
      } catch {
        throw new Error(
          `Invalid frontend origin configuration: ${value}`,
        );
      }

      const isLocalhost =
        url.hostname === 'localhost' ||
        url.hostname === '127.0.0.1';

      if (
        url.username ||
        url.password ||
        url.pathname !== '/' ||
        url.search ||
        url.hash ||
        (this.isProduction && url.protocol !== 'https:') ||
        (!this.isProduction &&
          url.protocol !== 'https:' &&
          !(isLocalhost && url.protocol === 'http:'))
      ) {
        throw new Error(
          `Invalid frontend origin configuration: ${value}`,
        );
      }

      allowedOrigins.add(url.origin);
    }

    return allowedOrigins;
  }

  // ---------------------------------------------------------------------------
  // Cookies
  // ---------------------------------------------------------------------------

  private getCookieOptions(): CookieOptions {
    return {
      httpOnly: true,
      secure: this.isProduction,
      sameSite: this.sameSite,
      path: '/auth',
      maxAge: REFRESH_COOKIE_MAX_AGE,
      ...(this.cookieDomain
        ? { domain: this.cookieDomain }
        : {}),
    };
  }

  private setRefreshCookie(
    response: Response,
    refreshToken: string,
  ): void {
    response.cookie(
      REFRESH_COOKIE_NAME,
      refreshToken,
      this.getCookieOptions(),
    );
  }

  private clearRefreshCookie(response: Response): void {
    response.clearCookie(REFRESH_COOKIE_NAME, {
      httpOnly: true,
      secure: this.isProduction,
      sameSite: this.sameSite,
      path: '/auth',
      ...(this.cookieDomain
        ? { domain: this.cookieDomain }
        : {}),
    });
  }

  private getRefreshToken(request: Request): string {
    const refreshToken =
      request.cookies?.[REFRESH_COOKIE_NAME];

    if (
      typeof refreshToken !== 'string' ||
      refreshToken.length !== 96 ||
      !/^[a-f0-9]{96}$/i.test(refreshToken)
    ) {
      throw new UnauthorizedException(
        'Refresh token is missing or invalid',
      );
    }

    return refreshToken;
  }

  // ---------------------------------------------------------------------------
  // Request security
  // ---------------------------------------------------------------------------

  private assertAllowedOrigin(request: Request): void {
    const origin = request.headers.origin;

    if (origin) {
      if (!this.allowedOrigins.has(origin)) {
        throw new UnauthorizedException(
          'Invalid request origin',
        );
      }

      return;
    }

    const referer = request.headers.referer;

    if (referer) {
      let refererOrigin: string;

      try {
        refererOrigin = new URL(referer).origin;
      } catch {
        throw new UnauthorizedException(
          'Invalid request origin',
        );
      }

      if (!this.allowedOrigins.has(refererOrigin)) {
        throw new UnauthorizedException(
          'Invalid request origin',
        );
      }

      return;
    }

    if (this.isProduction) {
      throw new UnauthorizedException(
        'Request origin is required',
      );
    }
  }

  private setNoStore(response: Response): void {
    response.setHeader(
      'Cache-Control',
      'no-store, no-cache, must-revalidate, private',
    );

    response.setHeader('Pragma', 'no-cache');
  }

  // ---------------------------------------------------------------------------
  // Register
  // ---------------------------------------------------------------------------

  @Post('register')
  @Throttle({
    default: {
      ttl: 3_600_000,
      limit: 5,
    },
  })
  async register(
    @Body() registerDto: RegisterDto,
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ) {
    this.assertAllowedOrigin(request);
    this.setNoStore(response);

    // Registration does not create an authenticated session.
    // The user must verify their email and then log in.
    return this.authService.register(registerDto);
  }

  // ---------------------------------------------------------------------------
  // Login
  // ---------------------------------------------------------------------------

  @Post('login')
  @Throttle({
    default: {
      ttl: 60_000,
      limit: 5,
    },
  })
  async login(
    @Body() loginDto: LoginDto,
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ) {
    this.assertAllowedOrigin(request);
    this.setNoStore(response);

    const result = await this.authService.login(
      loginDto.email,
      loginDto.password,
    );

    this.setRefreshCookie(response, result.refreshToken);

    const { refreshToken, ...safeResponse } = result;

    return safeResponse;
  }

  // ---------------------------------------------------------------------------
  // Verify email
  // ---------------------------------------------------------------------------

  @Post('verify-email')
  @Throttle({
    default: {
      ttl: 60_000,
      limit: 10,
    },
  })
  verifyEmail(
    @Body() dto: VerifyEmailDto,
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ) {
    this.assertAllowedOrigin(request);
    this.setNoStore(response);

    return this.authService.verifyEmail(dto.token);
  }

  // ---------------------------------------------------------------------------
  // Resend verification
  // ---------------------------------------------------------------------------

  @Post('resend-verification')
  @Throttle({
    default: {
      ttl: 3_600_000,
      limit: 3,
    },
  })
  resendVerification(
    @Body() dto: ResendVerificationDto,
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ) {
    this.assertAllowedOrigin(request);
    this.setNoStore(response);

    return this.authService.resendVerification(dto.email);
  }

  // ---------------------------------------------------------------------------
  // Forgot password
  // ---------------------------------------------------------------------------

  @Post('forgot-password')
  @Throttle({
    default: {
      ttl: 3_600_000,
      limit: 10,
    },
  })
  forgotPassword(
    @Body() dto: ForgotPasswordDto,
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ) {
    this.assertAllowedOrigin(request);
    this.setNoStore(response);

    return this.authService.forgotPassword(dto.email);
  }

  // ---------------------------------------------------------------------------
  // Reset password
  // ---------------------------------------------------------------------------

  @Post('reset-password')
  @Throttle({
    default: {
      ttl: 60_000,
      limit: 5,
    },
  })
  resetPassword(
    @Body() dto: ResetPasswordDto,
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ) {
    this.assertAllowedOrigin(request);
    this.setNoStore(response);

    return this.authService.resetPassword(
      dto.token,
      dto.password,
    );
  }

  // ---------------------------------------------------------------------------
  // Refresh
  // ---------------------------------------------------------------------------

  @Post('refresh')
  @Throttle({
    default: {
      ttl: 60_000,
      limit: 20,
    },
  })
  async refresh(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ) {
    this.assertAllowedOrigin(request);
    this.setNoStore(response);

    const refreshToken = this.getRefreshToken(request);

    try {
      const result =
        await this.authService.refresh(refreshToken);

      this.setRefreshCookie(response, result.refreshToken);

      return {
        accessToken: result.accessToken,
      };
    } catch (error) {
      // Clear invalid credentials, but preserve the cookie on
      // unexpected server/database errors.
      if (error instanceof UnauthorizedException) {
        this.clearRefreshCookie(response);
      }

      throw error;
    }
  }

  // ---------------------------------------------------------------------------
  // Logout
  // ---------------------------------------------------------------------------

  @Post('logout')
  @Throttle({
    default: {
      ttl: 60_000,
      limit: 20,
    },
  })
  async logout(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ) {
    this.assertAllowedOrigin(request);
    this.setNoStore(response);

    const refreshToken =
      request.cookies?.[REFRESH_COOKIE_NAME];

    try {
      if (
        typeof refreshToken === 'string' &&
        refreshToken.length === 96 &&
        /^[a-f0-9]{96}$/i.test(refreshToken)
      ) {
        await this.authService.logout(refreshToken);
      }
    } finally {
      this.clearRefreshCookie(response);
    }

    return {
      message: 'Logged out successfully',
    };
  }
}