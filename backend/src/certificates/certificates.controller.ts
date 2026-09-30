import {
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Post,
  Request,
  Res,
  UseGuards,
} from '@nestjs/common';

import type { Response } from 'express';

import { CertificatesService } from './certificates.service.js';

import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { UserRole } from '../generated/prisma/enums.js';

interface AuthenticatedRequest {
  user: {
    id: number;
    email?: string;
    role: UserRole;
  };
}

@Controller('certificates')
@UseGuards(JwtAuthGuard)
export class CertificatesController {
  constructor(
    private readonly certificatesService: CertificatesService,
  ) {}

  @Post('registrations/:registrationId/generate')
  generateCertificate(
    @Param(
      'registrationId',
      ParseIntPipe,
    )
    registrationId: number,
    @Request() req: AuthenticatedRequest,
  ) {
    return this.certificatesService.generateCertificate(
      registrationId,
      req.user.id,
      req.user.role,
    );
  }

  @Get('events/:eventId')
  getEventCertificates(
    @Param(
      'eventId',
      ParseIntPipe,
    )
    eventId: number,
    @Request() req: AuthenticatedRequest,
  ) {
    return this.certificatesService.getEventCertificates(
      eventId,
      req.user.id,
      req.user.role,
    );
  }

  @Get('my')
  getMyCertificates(
    @Request() req: AuthenticatedRequest,
  ) {
    return this.certificatesService.getMyCertificates(
      req.user.id,
    );
  }

  @Get(':certificateId')
  getCertificate(
    @Param(
      'certificateId',
      ParseIntPipe,
    )
    certificateId: number,
    @Request() req: AuthenticatedRequest,
  ) {
    return this.certificatesService.getCertificate(
      certificateId,
      req.user.id,
      req.user.role,
    );
  }

  @Get(':certificateId/pdf')
  async downloadCertificatePdf(
    @Param(
      'certificateId',
      ParseIntPipe,
    )
    certificateId: number,
    @Request() req: AuthenticatedRequest,
    @Res() res: Response,
  ) {
    const pdf =
      await this.certificatesService.generateCertificatePdf(
        certificateId,
        req.user.id,
        req.user.role,
      );

    res.set({
      'Content-Type': 'application/pdf',
      'Content-Disposition':
        `attachment; filename="certificate-${certificateId}.pdf"`,
      'Content-Length': pdf.length,
    });

    res.end(Buffer.from(pdf));
  }
}
