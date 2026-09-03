import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';

import {
  RegistrationStatus,
  UserRole,
} from '../generated/prisma/enums.js';

import { PrismaService } from '../prisma/prisma.service.js';

@Injectable()
export class CertificatesService {
  constructor(private readonly prisma: PrismaService) {}

  // ============================================
  // GENERATE CERTIFICATE
  // ============================================
  async generateCertificate(
    registrationId: number,
    userId: number,
    userRole: UserRole,
  ) {
    const registration =
      await this.prisma.registration.findUnique({
        where: {
          id: registrationId,
        },
        include: {
          user: {
            select: {
              id: true,
              name: true,
              email: true,
            },
          },
          event: {
            select: {
              id: true,
              title: true,
              description: true,
              startDate: true,
              endDate: true,
              organizerId: true,
            },
          },
        },
      });

    if (!registration) {
      throw new NotFoundException(
        'Registration not found',
      );
    }

    // ============================================
    // AUTHORIZATION
    // ============================================
    if (
      userRole !== UserRole.ADMIN &&
      registration.event.organizerId !== userId
    ) {
      throw new ForbiddenException(
        'You can only generate certificates for your own events',
      );
    }

    // ============================================
    // MUST HAVE ATTENDED
    // ============================================
    if (
      registration.status !==
      RegistrationStatus.ATTENDED
    ) {
      throw new ForbiddenException(
        'Certificate can only be generated for participants who attended the event',
      );
    }

    // ============================================
    // CHECK EXISTING CERTIFICATE
    // ============================================
    const existingCertificate =
      await this.prisma.certificate.findUnique({
        where: {
          userId_eventId: {
            userId: registration.user.id,
            eventId: registration.event.id,
          },
        },
      });

    if (existingCertificate) {
      throw new ConflictException(
        'Certificate has already been generated for this participant',
      );
    }

    // ============================================
    // GENERATE UNIQUE CERTIFICATE NUMBER
    // ============================================
    const certificateNo =
      await this.generateCertificateNumber();

    // ============================================
    // SAVE CERTIFICATE RECORD
    // ============================================
    const certificate =
      await this.prisma.certificate.create({
        data: {
          certificateNo,
          userId: registration.user.id,
          eventId: registration.event.id,
        },
      });

    return {
      message: 'Certificate generated successfully',
      certificate,
      participant: registration.user,
      event: registration.event,
    };
  }

  // ============================================
  // GENERATE UNIQUE CERTIFICATE NUMBER
  // ============================================
  private async generateCertificateNumber(): Promise<string> {
    let certificateNo = '';

    while (true) {
      const randomPart = Math.floor(
        100000 + Math.random() * 900000,
      );

      certificateNo = `EVX-${new Date().getFullYear()}-${randomPart}`;

      const existing =
        await this.prisma.certificate.findUnique({
          where: {
            certificateNo,
          },
        });

      if (!existing) {
        return certificateNo;
      }
    }
  }

  // ============================================
  // GET PARTICIPANT CERTIFICATES
  // ============================================
  async getMyCertificates(userId: number) {
    return this.prisma.certificate.findMany({
      where: {
        userId,
      },
      include: {
        event: {
          select: {
            id: true,
            title: true,
            description: true,
            startDate: true,
            endDate: true,
          },
        },
      },
      orderBy: {
        issuedAt: 'desc',
      },
    });
  }

  // ============================================
  // GET ONE CERTIFICATE
  // ============================================
  async getCertificate(
    certificateId: number,
    userId: number,
    userRole: UserRole,
  ) {
    const certificate =
      await this.prisma.certificate.findUnique({
        where: {
          id: certificateId,
        },
        include: {
          user: {
            select: {
              id: true,
              name: true,
              email: true,
            },
          },
          event: {
            select: {
              id: true,
              title: true,
              description: true,
              startDate: true,
              endDate: true,
              organizerId: true,
            },
          },
        },
      });

    if (!certificate) {
      throw new NotFoundException(
        'Certificate not found',
      );
    }

    // Certificate owner can view it.
    // Admin can view any certificate.
    // Event organizer can view certificates for their event.
    if (
      userRole !== UserRole.ADMIN &&
      certificate.userId !== userId &&
      certificate.event.organizerId !== userId
    ) {
      throw new ForbiddenException(
        'You do not have permission to view this certificate',
      );
    }

    return certificate;
  }

  async getEventCertificates(
  eventId: number,
  userId: number,
  role: UserRole,
) {
  const event = await this.prisma.event.findUnique({
    where: { id: eventId },
    select: {
      id: true,
      organizerId: true,
    },
  });

  if (!event) {
    throw new NotFoundException('Event not found.');
  }

  if (role !== UserRole.ADMIN && event.organizerId !== userId) {
    throw new ForbiddenException(
      'You do not have permission to view certificates for this event.',
    );
  }

  return this.prisma.certificate.findMany({
    where: {
      eventId,
    },
    orderBy: {
      issuedAt: 'desc',
    },
    select: {
      id: true,
      certificateNo: true,
      issuedAt: true,
      userId: true,
      eventId: true,
      user: {
        select: {
          id: true,
          name: true,
          email: true,
        },
      },
    },
  });
}

  // ============================================
  // GENERATE CERTIFICATE PDF
  // ============================================
  async generateCertificatePdf(
    certificateId: number,
    userId: number,
    userRole: UserRole,
  ) {
    const certificate =
      await this.getCertificate(
        certificateId,
        userId,
        userRole,
      );

    const pdfDoc =
      await PDFDocument.create();

    const page = pdfDoc.addPage([
      842,
      595,
    ]);

    const {
      width,
      height,
    } = page.getSize();

    const boldFont =
      await pdfDoc.embedFont(
        StandardFonts.HelveticaBold,
      );

    const regularFont =
      await pdfDoc.embedFont(
        StandardFonts.Helvetica,
      );

    // ============================================
    // BORDER
    // ============================================

    page.drawRectangle({
      x: 25,
      y: 25,
      width: width - 50,
      height: height - 50,
      borderWidth: 3,
      borderColor: rgb(
        0.12,
        0.25,
        0.45,
      ),
    });

    page.drawRectangle({
      x: 35,
      y: 35,
      width: width - 70,
      height: height - 70,
      borderWidth: 1,
      borderColor: rgb(
        0.55,
        0.65,
        0.75,
      ),
    });

    // ============================================
    // HEADER
    // ============================================

    const title =
      'CERTIFICATE OF PARTICIPATION';

    const titleSize = 30;

    page.drawText(title, {
      x:
        (width -
          boldFont.widthOfTextAtSize(
            title,
            titleSize,
          )) /
        2,
      y: height - 105,
      size: titleSize,
      font: boldFont,
      color: rgb(
        0.08,
        0.18,
        0.35,
      ),
    });

    // ============================================
    // SUBTITLE
    // ============================================

    const subtitle =
      'This certificate is proudly presented to';

    const subtitleSize = 16;

    page.drawText(subtitle, {
      x:
        (width -
          regularFont.widthOfTextAtSize(
            subtitle,
            subtitleSize,
          )) /
        2,
      y: height - 155,
      size: subtitleSize,
      font: regularFont,
      color: rgb(
        0.35,
        0.35,
        0.35,
      ),
    });

    // ============================================
    // PARTICIPANT NAME
    // ============================================

    const participantName =
      certificate.user.name;

    const nameSize = 32;

    page.drawText(
      participantName,
      {
        x:
          (width -
            boldFont.widthOfTextAtSize(
              participantName,
              nameSize,
            )) /
          2,
        y: height - 210,
        size: nameSize,
        font: boldFont,
        color: rgb(
          0.05,
          0.12,
          0.25,
        ),
      },
    );

    // ============================================
    // DESCRIPTION
    // ============================================

    const description =
      'for successfully participating in';

    const descriptionSize = 16;

    page.drawText(
      description,
      {
        x:
          (width -
            regularFont.widthOfTextAtSize(
              description,
              descriptionSize,
            )) /
          2,
        y: height - 255,
        size: descriptionSize,
        font: regularFont,
        color: rgb(
          0.35,
          0.35,
          0.35,
        ),
      },
    );

    // ============================================
    // EVENT NAME
    // ============================================

    const eventTitle =
      certificate.event.title;

    const eventSize = 24;

    page.drawText(
      eventTitle,
      {
        x:
          (width -
            boldFont.widthOfTextAtSize(
              eventTitle,
              eventSize,
            )) /
          2,
        y: height - 300,
        size: eventSize,
        font: boldFont,
        color: rgb(
          0.12,
          0.30,
          0.55,
        ),
      },
    );

    // ============================================
    // DATE
    // ============================================

    const eventDate =
      new Date(
        certificate.event.startDate,
      ).toLocaleDateString(
        'en-US',
        {
          year: 'numeric',
          month: 'long',
          day: 'numeric',
        },
      );

    const dateText =
      `Event Date: ${eventDate}`;

    page.drawText(
      dateText,
      {
        x:
          (width -
            regularFont.widthOfTextAtSize(
              dateText,
              14,
            )) /
          2,
        y: height - 345,
        size: 14,
        font: regularFont,
        color: rgb(
          0.35,
          0.35,
          0.35,
        ),
      },
    );

    // ============================================
    // CERTIFICATE NUMBER
    // ============================================

    const certificateText =
      `Certificate No: ${certificate.certificateNo}`;

    page.drawText(
      certificateText,
      {
        x: 65,
        y: 65,
        size: 11,
        font: regularFont,
        color: rgb(
          0.35,
          0.35,
          0.35,
        ),
      },
    );

    // ============================================
    // ISSUED DATE
    // ============================================

    const issuedDate =
      new Date(
        certificate.issuedAt,
      ).toLocaleDateString(
        'en-US',
        {
          year: 'numeric',
          month: 'long',
          day: 'numeric',
        },
      );

    const issuedText =
      `Issued: ${issuedDate}`;

    page.drawText(
      issuedText,
      {
        x:
          width -
          65 -
          regularFont.widthOfTextAtSize(
            issuedText,
            11,
          ),
        y: 65,
        size: 11,
        font: regularFont,
        color: rgb(
          0.35,
          0.35,
          0.35,
        ),
      },
    );

    // ============================================
    // SIGNATURE LINE
    // ============================================

    page.drawLine({
      start: {
        x: width / 2 - 100,
        y: 105,
      },
      end: {
        x: width / 2 + 100,
        y: 105,
      },
      thickness: 1,
      color: rgb(
        0.25,
        0.25,
        0.25,
      ),
    });

    const signatureText =
      'Event Organizer';

    page.drawText(
      signatureText,
      {
        x:
          (width -
            regularFont.widthOfTextAtSize(
              signatureText,
              12,
            )) /
          2,
        y: 85,
        size: 12,
        font: regularFont,
        color: rgb(
          0.30,
          0.30,
          0.30,
        ),
      },
    );

    // ============================================
    // RETURN PDF
    // ============================================

    return pdfDoc.save();
  }
}