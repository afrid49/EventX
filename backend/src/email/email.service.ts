
import {
  BadRequestException,
  Injectable,
  Logger,
} from '@nestjs/common';

import { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';

interface SendEmailInput {
  to: string;
  subject: string;
  template: string;
  data: Record<string, unknown>;
}

const ALLOWED_TEMPLATES = new Set([
  'verify-email',
  'password-reset',
]);

const MAX_DATA_BYTES = 32_000;

@Injectable()
export class EmailService {
  private readonly logger = new Logger(EmailService.name);

  constructor(private readonly prisma: PrismaService) {}

  async send(input: SendEmailInput): Promise<void> {
    if (
      !input ||
      typeof input.to !== 'string' ||
      typeof input.subject !== 'string' ||
      typeof input.template !== 'string' ||
      typeof input.data !== 'object' ||
      input.data === null ||
      Array.isArray(input.data)
    ) {
      throw new BadRequestException('Invalid email request');
    }

    const to = input.to.trim().toLowerCase();
    const subject = input.subject.trim();
    const template = input.template.trim();

    if (
      to.length > 254 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to)
    ) {
      throw new BadRequestException('Invalid email address');
    }

    if (!subject || subject.length > 200) {
      throw new BadRequestException('Invalid email subject');
    }

    if (!ALLOWED_TEMPLATES.has(template)) {
      throw new BadRequestException('Unsupported email template');
    }

    let serialized: string;

    try {
      const result = JSON.stringify(input.data);

      if (!result) {
        throw new Error('Empty email data');
      }

      serialized = result;
    } catch {
      throw new BadRequestException('Invalid email data');
    }

    if (Buffer.byteLength(serialized, 'utf8') > MAX_DATA_BYTES) {
      throw new BadRequestException('Email data is too large');
    }

    let data: Prisma.InputJsonValue;

    try {
      data = JSON.parse(serialized) as Prisma.InputJsonValue;
    } catch {
      throw new BadRequestException('Invalid email data');
    }

    const email = await this.prisma.emailOutbox.create({
      data: {
        to,
        subject,
        template,
        data,
      },
      select: {
        id: true,
      },
    });

    this.logger.log(`Queued email ${email.id} (${template})`);
  }
}
