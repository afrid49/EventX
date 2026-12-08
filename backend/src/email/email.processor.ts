
import {
  Injectable,
  Logger,
  OnModuleInit,
} from '@nestjs/common';

import { Cron, CronExpression } from '@nestjs/schedule';
import { randomUUID } from 'node:crypto';
import { Resend } from 'resend';

import { PrismaService } from '../prisma/prisma.service.js';

interface ClaimedEmail {
  id: number;
  to: string;
  subject: string;
  template: string;
  data: unknown;
  attempts: number;
  lockToken: string;
}

@Injectable()
export class EmailProcessor implements OnModuleInit {
  private readonly logger = new Logger(EmailProcessor.name);

  private readonly resend: Resend | null;
  private readonly from: string;
  private readonly frontendOrigin: string;

  private readonly maxAttempts = 5;
  private readonly batchSize = 10;
  private readonly lockTimeoutMs = 30 * 60 * 1000;

  private isDraining = false;

  constructor(private readonly prisma: PrismaService) {
    const apiKey = process.env.RESEND_API_KEY?.trim();
    const emailFrom = process.env.EMAIL_FROM?.trim();
    const frontendUrl = process.env.FRONTEND_URL?.trim();

    this.resend = apiKey ? new Resend(apiKey) : null;
    this.from = emailFrom ?? '';

    if (frontendUrl) {
      try {
        const url = new URL(frontendUrl);

        const isLocalhost =
          url.hostname === 'localhost' ||
          url.hostname === '127.0.0.1';

        const validProtocol =
          url.protocol === 'https:' ||
          (process.env.NODE_ENV !== 'production' &&
            isLocalhost &&
            url.protocol === 'http:');

        if (
          !validProtocol ||
          url.username ||
          url.password ||
          url.pathname !== '/' ||
          url.search ||
          url.hash
        ) {
          throw new Error('Invalid FRONTEND_URL');
        }

        this.frontendOrigin = url.origin;
      } catch {
        throw new Error(
          'FRONTEND_URL must be a valid HTTPS origin in production',
        );
      }
    } else {
      if (process.env.NODE_ENV === 'production') {
        throw new Error('FRONTEND_URL is required in production');
      }

      this.frontendOrigin = 'http://localhost:3001';
    }
  }

  onModuleInit(): void {
    const isProduction = process.env.NODE_ENV === 'production';

    if (!this.resend) {
      const message =
        'RESEND_API_KEY is missing. Email delivery is disabled.';

      if (isProduction) {
        throw new Error(message);
      }

      this.logger.warn(message);
    }

    if (!this.from) {
      const message = 'EMAIL_FROM is missing.';

      if (isProduction) {
        throw new Error(message);
      }

      this.logger.warn(message);
    }
  }

  @Cron(CronExpression.EVERY_MINUTE)
  async drain(): Promise<void> {
    if (!this.resend || !this.from || this.isDraining) {
      return;
    }

    this.isDraining = true;

    try {
      await this.recoverStaleEmails();

      const emails = await this.claimPendingEmails();

      if (emails.length === 0) {
        return;
      }

      const results = await Promise.allSettled(
        emails.map((email) => this.processEmail(email)),
      );

      for (const result of results) {
        if (result.status === 'rejected') {
          this.logger.error(
            'Unexpected email processing error',
            this.getErrorMessage(result.reason),
          );
        }
      }
    } catch (error) {
      this.logger.error(
        'Email queue processing failed',
        this.getErrorMessage(error),
      );
    } finally {
      this.isDraining = false;
    }
  }

  private async recoverStaleEmails(): Promise<void> {
    const staleBefore = new Date(
      Date.now() - this.lockTimeoutMs,
    );

    const failed = await this.prisma.emailOutbox.updateMany({
      where: {
        status: 'PROCESSING',
        lockedAt: { lt: staleBefore },
        attempts: { gte: this.maxAttempts },
      },
      data: {
        status: 'FAILED',
        lockedAt: null,
        lockToken: null,
        data: {},
        lastError: 'Processing timed out after the final attempt',
      },
    });

    const recovered = await this.prisma.emailOutbox.updateMany({
      where: {
        status: 'PROCESSING',
        lockedAt: { lt: staleBefore },
        attempts: { lt: this.maxAttempts },
      },
      data: {
        status: 'PENDING',
        lockedAt: null,
        lockToken: null,
        nextAttemptAt: new Date(),
        lastError: 'Recovered after a processing timeout',
      },
    });

    if (failed.count > 0 || recovered.count > 0) {
      this.logger.warn(
        `Recovered ${recovered.count} email(s); permanently failed ${failed.count}`,
      );
    }
  }

  private async claimPendingEmails(): Promise<ClaimedEmail[]> {
    const batchToken = randomUUID();

    return this.prisma.$queryRaw<ClaimedEmail[]>`
      WITH candidates AS (
        SELECT "id"
        FROM "EmailOutbox"
        WHERE
          "status" = 'PENDING'::"EmailStatus"
          AND "attempts" < ${this.maxAttempts}
          AND "nextAttemptAt" <= NOW()
        ORDER BY "createdAt" ASC
        LIMIT ${this.batchSize}
        FOR UPDATE SKIP LOCKED
      )
      UPDATE "EmailOutbox" AS email
      SET
        "status" = 'PROCESSING'::"EmailStatus",
        "lockedAt" = NOW(),
        "lockToken" = ${batchToken} || '-' || email."id"::text,
        "attempts" = email."attempts" + 1,
        "updatedAt" = NOW()
      FROM candidates
      WHERE email."id" = candidates."id"
      RETURNING
        email."id",
        email."to",
        email."subject",
        email."template",
        email."data",
        email."attempts",
        email."lockToken"
    `;
  }

  private async processEmail(
    email: ClaimedEmail,
  ): Promise<void> {
    try {
      const data = this.asRecord(email.data);
      const html = this.render(email.template, data);

      const result = await this.resend!.emails.send({
        from: this.from,
        to: email.to,
        subject: email.subject,
        html,
      });

      if (result.error) {
        throw new Error(result.error.message);
      }

      const updated = await this.prisma.emailOutbox.updateMany({
        where: {
          id: email.id,
          status: 'PROCESSING',
          lockToken: email.lockToken,
        },
        data: {
          status: 'SENT',
          sentAt: new Date(),
          lockedAt: null,
          lockToken: null,
          lastError: null,
          data: {},
        },
      });

      if (updated.count === 0) {
        this.logger.warn(
          `Email ${email.id} was accepted by Resend, but its processing lock was lost`,
        );
        return;
      }

      this.logger.log(`Email ${email.id} sent successfully`);
    } catch (error) {
      try {
        await this.recordFailure(email, error);
      } catch (recordError) {
        this.logger.error(
          `Could not record failure for email ${email.id}`,
          this.getErrorMessage(recordError),
        );
      }
    }
  }

  private async recordFailure(
    email: ClaimedEmail,
    error: unknown,
  ): Promise<void> {
    const attempts = email.attempts;
    const permanentlyFailed = attempts >= this.maxAttempts;

    const baseDelay = Math.min(
      60_000 * 2 ** Math.max(0, attempts - 1),
      6 * 60 * 60 * 1000,
    );

    const jitter = Math.floor(Math.random() * 30_000);
    const retryAt = new Date(Date.now() + baseDelay + jitter);

    const updated = await this.prisma.emailOutbox.updateMany({
      where: {
        id: email.id,
        status: 'PROCESSING',
        lockToken: email.lockToken,
      },
      data: {
        status: permanentlyFailed ? 'FAILED' : 'PENDING',
        lockedAt: null,
        lockToken: null,
        nextAttemptAt: retryAt,
        lastError: this.getErrorMessage(error).slice(0, 1000),
        ...(permanentlyFailed ? { data: {} } : {}),
      },
    });

    if (updated.count === 0) {
      this.logger.warn(
        `Could not update failed email ${email.id}; its processing lock is no longer owned`,
      );
      return;
    }

    if (permanentlyFailed) {
      this.logger.error(
        `Email ${email.id} permanently failed after ${attempts} attempts`,
      );
    } else {
      this.logger.warn(
        `Email ${email.id} failed on attempt ${attempts}; retry scheduled`,
      );
    }
  }

  private render(
    template: string,
    data: Record<string, unknown>,
  ): string {
    const name = this.escapeHtml(
      typeof data.name === 'string'
        ? data.name.slice(0, 100)
        : 'there',
    );

    switch (template) {
      case 'verify-email': {
        const verifyUrl = this.safeUrl(data.verifyUrl);

        return `
          <!doctype html>
          <html lang="en">
            <head>
              <meta charset="UTF-8">
              <meta name="viewport" content="width=device-width, initial-scale=1">
              <title>Verify your EventX email</title>
            </head>
            <body>
              <h2>Hi ${name},</h2>
              <p>Welcome to EventX!</p>
              <p>Please verify your email address using the link below.</p>
              <p><a href="${verifyUrl}">Verify email</a></p>
              <p>This link expires in 24 hours.</p>
              <p>If you did not create an EventX account, you can ignore this email.</p>
            </body>
          </html>
        `;
      }

      case 'password-reset': {
        const resetUrl = this.safeUrl(data.resetUrl);

        return `
          <!doctype html>
          <html lang="en">
            <head>
              <meta charset="UTF-8">
              <meta name="viewport" content="width=device-width, initial-scale=1">
              <title>Reset your EventX password</title>
            </head>
            <body>
              <h2>Hi ${name},</h2>
              <p>You requested a password reset.</p>
              <p>Use the link below to set a new password.</p>
              <p><a href="${resetUrl}">Reset password</a></p>
              <p>This link expires in 1 hour.</p>
              <p>If you did not request this, ignore this email.</p>
            </body>
          </html>
        `;
      }

      default:
        throw new Error('Unsupported email template');
    }
  }

  private safeUrl(value: unknown): string {
    if (typeof value !== 'string' || value.length > 2048) {
      throw new Error('Invalid email link');
    }

    let url: URL;

    try {
      url = new URL(value);
    } catch {
      throw new Error('Invalid email link');
    }

    if (
      url.origin !== this.frontendOrigin ||
      url.username ||
      url.password ||
      url.protocol !== new URL(this.frontendOrigin).protocol
    ) {
      throw new Error('Email link does not match FRONTEND_URL');
    }

    return this.escapeHtml(url.toString());
  }

  private escapeHtml(value: string): string {
    return value.replace(/[&<>"']/g, (character) => {
      const entities: Record<string, string> = {
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;',
      };

      return entities[character];
    });
  }

  private asRecord(value: unknown): Record<string, unknown> {
    if (
      typeof value !== 'object' ||
      value === null ||
      Array.isArray(value)
    ) {
      throw new Error('Invalid email template data');
    }

    return value as Record<string, unknown>;
  }

  private getErrorMessage(error: unknown): string {
    if (error instanceof Error) {
      return error.message;
    }

    if (
      typeof error === 'object' &&
      error !== null &&
      'message' in error &&
      typeof error.message === 'string'
    ) {
      return error.message;
    }

    return 'Unknown email processing error';
  }
}
