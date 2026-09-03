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

@Controller('certificates')
@UseGuards(JwtAuthGuard)
export class CertificatesController {
  constructor(
    private readonly certificatesService: CertificatesService,
  ) {}

  // ============================================
  // GENERATE CERTIFICATE
  // ORGANIZER / ADMIN
  // ============================================
  @Post('registrations/:registrationId/generate')
  generateCertificate(
    @Param('registrationId', ParseIntPipe)
    registrationId: number,
    @Request()
    req: {
      user: {
        id: number;
        role: UserRole;
      };
    },
  ) {
    return this.certificatesService.generateCertificate(
      registrationId,
      req.user.id,
      req.user.role,
    );
  }

  // ============================================
  // GET EVENT CERTIFICATES
  // ORGANIZER / ADMIN
  // ============================================
  @Get('events/:eventId')
  getEventCertificates(
    @Param('eventId', ParseIntPipe)
    eventId: number,
    @Request()
    req: {
      user: {
        id: number;
        role: UserRole;
      };
    },
  ) {
    return this.certificatesService.getEventCertificates(
      eventId,
      req.user.id,
      req.user.role,
    );
  }

  // ============================================
  // GET MY CERTIFICATES
  // PARTICIPANT
  // ============================================
  @Get('my')
  getMyCertificates(
    @Request()
    req: {
      user: {
        id: number;
      };
    },
  ) {
    return this.certificatesService.getMyCertificates(
      req.user.id,
    );
  }

  // ============================================
  // GET ONE CERTIFICATE
  // ============================================
  @Get(':certificateId')
  getCertificate(
    @Param('certificateId', ParseIntPipe)
    certificateId: number,
    @Request()
    req: {
      user: {
        id: number;
        role: UserRole;
      };
    },
  ) {
    return this.certificatesService.getCertificate(
      certificateId,
      req.user.id,
      req.user.role,
    );
  }

  // ============================================
  // DOWNLOAD CERTIFICATE PDF
  // ============================================
  @Get(':certificateId/pdf')
  async downloadCertificatePdf(
    @Param('certificateId', ParseIntPipe)
    certificateId: number,
    @Request()
    req: {
      user: {
        id: number;
        role: UserRole;
      };
    },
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