import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { randomInt } from 'node:crypto';

import {
  PDFDocument,
  PDFFont,
  PDFPage,
  StandardFonts,
  rgb,
} from 'pdf-lib';

import { Prisma } from '../generated/prisma/client.js';

import {
  EventStatus,
  RegistrationStatus,
  UserRole,
} from '../generated/prisma/enums.js';

import { PrismaService } from '../prisma/prisma.service.js';
import { AuthorizationService } from '../auth/authorization.service.js';

const NAVY = rgb(0.106, 0.165, 0.369);
const NAVY_DARK = rgb(0.059, 0.118, 0.271);

const GOLD = rgb(0.788, 0.635, 0.153);
const GOLD_LIGHT = rgb(0.894, 0.749, 0.341);
const GOLD_BRIGHT = rgb(0.941, 0.796, 0.353);

const CREAM = rgb(0.988, 0.988, 0.969);

const TEXT_DARK = rgb(0.102, 0.102, 0.102);
const TEXT_MUTED = rgb(0.42, 0.42, 0.42);

const WHITE = rgb(1, 1, 1);
const STAR_GOLD = rgb(1, 0.965, 0.824);

type RGB = ReturnType<typeof rgb>;

@Injectable()
export class CertificatesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly authorization: AuthorizationService,
  ) {}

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
              location: true,
              startDate: true,
              endDate: true,
              organizerId: true,
              organizationId: true,
              status: true,
            },
          },
        },
      });

    if (!registration) {
      throw new NotFoundException(
        'Registration not found',
      );
    }

    await this.authorization.requireEventManagement(
      registration.event.id,
      userId,
      userRole,
    );

    if (
      registration.event.status ===
      EventStatus.CANCELLED
    ) {
      throw new ForbiddenException(
        'Certificates cannot be generated for a cancelled event',
      );
    }

    if (
      registration.status !==
      RegistrationStatus.ATTENDED
    ) {
      throw new ForbiddenException(
        'Certificate can only be generated for participants who attended the event',
      );
    }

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

    const certificateNo =
      await this.generateCertificateNumber();

    let certificate;

    try {
      certificate =
        await this.prisma.certificate.create({
          data: {
            certificateNo,
            userId: registration.user.id,
            eventId: registration.event.id,
          },
        });
    } catch (error) {
      if (
        error instanceof
          Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictException(
          'Certificate has already been generated for this participant',
        );
      }

      throw error;
    }

    return {
      message:
        'Certificate generated successfully',

      certificate,

      participant: registration.user,

      event: registration.event,
    };
  }

  // ============================================
  // GENERATE UNIQUE CERTIFICATE NUMBER
  // ============================================

  private async generateCertificateNumber(): Promise<string> {
    while (true) {
      const randomPart = randomInt(
        100000,
        1000000,
      );

      const certificateNo =
        `EVX-${new Date().getFullYear()}-${randomPart}`;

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

  async getMyCertificates(
    userId: number,
  ) {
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
            location: true,
            startDate: true,
            endDate: true,
            organizationId: true,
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
              location: true,
              startDate: true,
              endDate: true,
              organizerId: true,
              organizationId: true,
            },
          },
        },
      });

    if (!certificate) {
      throw new NotFoundException(
        'Certificate not found',
      );
    }

    const isOwner =
      certificate.userId === userId;

    if (isOwner) {
      return certificate;
    }

    await this.authorization.requireEventManagement(
      certificate.event.id,
      userId,
      userRole,
    );

    return certificate;
  }

  // ============================================
  // GET ALL CERTIFICATES FOR AN EVENT
  // ============================================

  async getEventCertificates(
    eventId: number,
    userId: number,
    userRole: UserRole,
  ) {
    await this.authorization.requireEventManagement(
      eventId,
      userId,
      userRole,
    );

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

    const page =
      pdfDoc.addPage([842, 595]);

    const { width, height } =
      page.getSize();

    const boldFont =
      await pdfDoc.embedFont(
        StandardFonts.TimesRomanBold,
      );

    const regularFont =
      await pdfDoc.embedFont(
        StandardFonts.TimesRoman,
      );

    const italicFont =
      await pdfDoc.embedFont(
        StandardFonts.TimesRomanItalic,
      );

    const boldItalicFont =
      await pdfDoc.embedFont(
        StandardFonts.TimesRomanBoldItalic,
      );

    page.drawRectangle({
      x: 0,
      y: 0,
      width,
      height,
      color: CREAM,
    });

    this.drawDiamondPattern(
      page,
      width,
      height,
    );

    this.drawCornerDecorations(
      page,
      width,
      height,
    );

    page.drawRectangle({
      x: 30,
      y: 30,
      width: width - 60,
      height: height - 60,
      borderColor: GOLD,
      borderWidth: 1.2,
      borderOpacity: 0.85,
    });

    page.drawRectangle({
      x: 42,
      y: 42,
      width: width - 84,
      height: height - 84,
      borderColor: GOLD,
      borderWidth: 0.5,
      borderOpacity: 0.55,
    });

    this.drawHeader(
      page,
      width,
      boldFont,
      regularFont,
    );

    this.drawBody(
      page,
      width,
      certificate,
      boldFont,
      regularFont,
      italicFont,
      boldItalicFont,
    );

    this.drawSeal(
      page,
      width,
      height,
      boldItalicFont,
      regularFont,
    );

    this.drawSignatures(
      page,
      width,
      certificate,
      regularFont,
      italicFont,
      boldItalicFont,
    );

    this.drawFooter(
      page,
      width,
      certificate,
      regularFont,
      boldFont,
    );

    return pdfDoc.save();
  }

  // ============================================
  // CENTER TEXT
  // ============================================

  private centerText(
    page: PDFPage,
    text: string,
    y: number,
    font: PDFFont,
    size: number,
    color: RGB,
    opacity = 1,
  ) {
    const w =
      font.widthOfTextAtSize(
        text,
        size,
      );

    page.drawText(text, {
      x:
        (page.getWidth() - w) /
        2,
      y,
      size,
      font,
      color,
      opacity,
    });
  }

  // ============================================
  // SPACED CENTERED TEXT
  // ============================================

  private spacedCenteredText(
    page: PDFPage,
    text: string,
    y: number,
    font: PDFFont,
    size: number,
    color: RGB,
    spacing: number,
    opacity = 1,
  ) {
    let totalWidth = 0;

    for (const ch of text) {
      totalWidth +=
        font.widthOfTextAtSize(
          ch,
          size,
        ) + spacing;
    }

    totalWidth -= spacing;

    let x =
      (page.getWidth() -
        totalWidth) /
      2;

    for (const ch of text) {
      page.drawText(ch, {
        x,
        y,
        size,
        font,
        color,
        opacity,
      });

      x +=
        font.widthOfTextAtSize(
          ch,
          size,
        ) + spacing;
    }
  }

  // ============================================
  // WORD WRAP
  // ============================================

  private wrapText(
    text: string,
    maxWidth: number,
    font: PDFFont,
    size: number,
  ): string[] {
    const words =
      text.split(/\s+/);

    const lines: string[] = [];

    let current = '';

    for (const word of words) {
      const test = current
        ? `${current} ${word}`
        : word;

      if (
        font.widthOfTextAtSize(
          test,
          size,
        ) <= maxWidth
      ) {
        current = test;
      } else {
        if (current) {
          lines.push(current);
        }

        current = word;
      }
    }

    if (current) {
      lines.push(current);
    }

    return lines;
  }

  // ============================================
  // DIAMOND PATTERN
  // ============================================

  private drawDiamondPattern(
    page: PDFPage,
    width: number,
    height: number,
  ) {
    const step = 46;
    const size = 5;

    const parts: string[] = [];

    for (
      let svgY = 52;
      svgY < height - 52;
      svgY += step
    ) {
      for (
        let x = 52;
        x < width - 52;
        x += step
      ) {
        parts.push(
          `M ${x} ${svgY - size} ` +
            `L ${x + size} ${svgY} ` +
            `L ${x} ${svgY + size} ` +
            `L ${x - size} ${svgY} Z`,
        );
      }
    }

    page.drawSvgPath(
      parts.join(' '),
      {
        x: 0,
        y: height,
        color: NAVY,
        opacity: 0.045,
      },
    );
  }

  // ============================================
  // CORNER DECORATIONS
  // ============================================

  private drawCornerDecorations(
    page: PDFPage,
    width: number,
    height: number,
  ) {
    page.drawSvgPath(
      'M 0 0 L 285 0 L 0 215 Z',
      {
        x: 0,
        y: height,
        color: GOLD,
      },
    );

    page.drawSvgPath(
      'M 0 0 L 215 0 L 0 165 Z',
      {
        x: 0,
        y: height,
        color: NAVY,
      },
    );

    page.drawSvgPath(
      'M 72 32 L 112 32 L 72 68 Z',
      {
        x: 0,
        y: height,
        color: GOLD_BRIGHT,
      },
    );

    page.drawSvgPath(
      'M 0 0 L -285 0 L 0 -215 Z',
      {
        x: width,
        y: 0,
        color: GOLD,
      },
    );

    page.drawSvgPath(
      'M 0 0 L -215 0 L 0 -165 Z',
      {
        x: width,
        y: 0,
        color: NAVY,
      },
    );

    page.drawSvgPath(
      'M -72 -32 L -112 -32 L -72 -68 Z',
      {
        x: width,
        y: 0,
        color: GOLD_BRIGHT,
      },
    );

    page.drawSvgPath(
      'M 0 285 L 38 315 L 0 345 Z',
      {
        x: 0,
        y: height,
        color: NAVY,
      },
    );

    page.drawSvgPath(
      'M 0 245 L -32 275 L 0 305 Z',
      {
        x: width,
        y: height,
        color: NAVY,
      },
    );

    page.drawSvgPath(
      'M 38 513 L 88 513 L 38 463 Z',
      {
        x: 0,
        y: height,
        color: GOLD_LIGHT,
      },
    );

    page.drawSvgPath(
      'M -38 82 L -88 82 L -38 132 Z',
      {
        x: width,
        y: height,
        color: GOLD_LIGHT,
      },
    );
  }

  // ============================================
  // HEADER
  // ============================================

  private drawHeader(
    page: PDFPage,
    width: number,
    boldFont: PDFFont,
    regularFont: PDFFont,
  ) {
    this.spacedCenteredText(
      page,
      'CERTIFICATE',
      507,
      boldFont,
      46,
      NAVY,
      6,
    );

    this.spacedCenteredText(
      page,
      'OF PARTICIPATION',
      462,
      regularFont,
      16,
      NAVY,
      5,
    );

    const ruleY = 435;
    const ruleW = 340;

    page.drawLine({
      start: {
        x:
          width / 2 -
          ruleW / 2,
        y: ruleY,
      },
      end: {
        x:
          width / 2 +
          ruleW / 2,
        y: ruleY,
      },
      thickness: 1,
      color: GOLD,
      opacity: 0.9,
    });

    page.drawCircle({
      x: width / 2,
      y: ruleY,
      size: 2.2,
      color: GOLD,
    });
  }

  // ============================================
  // BODY
  // ============================================

  private drawBody(
    page: PDFPage,
    width: number,
    certificate: any,
    boldFont: PDFFont,
    regularFont: PDFFont,
    italicFont: PDFFont,
    boldItalicFont: PDFFont,
  ) {
    this.centerText(
      page,
      'This Certificate is Proudly Presented to:',
      393,
      regularFont,
      12,
      TEXT_DARK,
      0.85,
    );

    const name =
      certificate.user?.name ||
      'Participant';

    let nameSize = 48;

    const maxNameWidth =
      width - 240;

    while (
      nameSize > 24 &&
      italicFont.widthOfTextAtSize(
        name,
        nameSize,
      ) > maxNameWidth
    ) {
      nameSize -= 2;
    }

    this.centerText(
      page,
      name,
      340,
      italicFont,
      nameSize,
      GOLD,
    );

    const nameRuleY = 322;
    const nameRuleW = 380;

    page.drawLine({
      start: {
        x:
          width / 2 -
          nameRuleW / 2,
        y: nameRuleY,
      },
      end: {
        x:
          width / 2 +
          nameRuleW / 2,
        y: nameRuleY,
      },
      thickness: 0.8,
      color: GOLD,
      opacity: 0.75,
    });

    const prefix =
      'For being participant of ';

    const eventTitle =
      certificate.event?.title ||
      'Event';

    const prefixW =
      boldFont.widthOfTextAtSize(
        prefix,
        14,
      );

    const eventW =
      boldItalicFont.widthOfTextAtSize(
        eventTitle,
        14,
      );

    const totalW =
      prefixW + eventW;

    const startX =
      (width - totalW) / 2;

    page.drawText(prefix, {
      x: startX,
      y: 300,
      size: 14,
      font: boldFont,
      color: NAVY,
    });

    page.drawText(eventTitle, {
      x:
        startX + prefixW,
      y: 300,
      size: 14,
      font: boldItalicFont,
      color: NAVY_DARK,
    });

    const eventDate =
      new Date(
        certificate.event.startDate,
      ).toLocaleDateString(
        'en-US',
        {
          day: '2-digit',
          month: 'long',
          year: 'numeric',
        },
      );

    const location =
      certificate.event.location ||
      'the designated venue';

    const description =
      `Held on ${eventDate} at ${location}, this event brought ` +
      `together participants for a memorable experience of learning, ` +
      `collaboration and engagement. Your presence and contribution ` +
      `made it a success.`;

    const descWidth =
      width - 320;

    const lines =
      this.wrapText(
        description,
        descWidth,
        regularFont,
        10,
      );

    let descY = 265;

    for (const line of lines) {
      this.centerText(
        page,
        line,
        descY,
        regularFont,
        10,
        TEXT_MUTED,
        0.9,
      );

      descY -= 14;
    }
  }

  // ============================================
  // SEAL
  // ============================================

  private drawSeal(
    page: PDFPage,
    width: number,
    height: number,
    boldItalicFont: PDFFont,
    regularFont: PDFFont,
  ) {
    const cx = width - 165;
    const cy = 130;

    const outerR = 58;
    const innerR = 46;

    page.drawSvgPath(
      `M ${cx - 26} ${cy + 42} ` +
        `L ${cx - 42} ${cy + 118} ` +
        `L ${cx - 22} ${cy + 108} ` +
        `L ${cx - 2} ${cy + 118} ` +
        `L ${cx - 6} ${cy + 42} Z`,
      {
        x: 0,
        y: height,
        color: NAVY,
      },
    );

    page.drawSvgPath(
      `M ${cx + 6} ${cy + 42} ` +
        `L ${cx + 2} ${cy + 118} ` +
        `L ${cx + 22} ${cy + 108} ` +
        `L ${cx + 42} ${cy + 118} ` +
        `L ${cx + 26} ${cy + 42} Z`,
      {
        x: 0,
        y: height,
        color: NAVY,
      },
    );

    const starburst =
      this.buildStarburstPath(
        outerR,
        innerR,
        32,
        cx,
        cy,
      );

    page.drawSvgPath(
      starburst,
      {
        x: 0,
        y: height,
        color: GOLD,
      },
    );

    const pdfCy =
      height - cy;

    page.drawCircle({
      x: cx,
      y: pdfCy,
      size: innerR - 2,
      borderColor: GOLD_LIGHT,
      borderWidth: 1.4,
    });

    page.drawCircle({
      x: cx,
      y: pdfCy,
      size: innerR - 6,
      color: GOLD_LIGHT,
    });

    page.drawCircle({
      x: cx,
      y: pdfCy,
      size: innerR - 12,
      color: GOLD,
    });

    this.drawStarsRow(
      page,
      cx,
      cy - 18,
      5,
      3,
      height,
      STAR_GOLD,
    );

    const eventX = 'EventX';

    const eventXW =
      boldItalicFont.widthOfTextAtSize(
        eventX,
        15,
      );

    page.drawText(eventX, {
      x:
        cx -
        eventXW / 2,
      y: pdfCy - 5,
      size: 15,
      font: boldItalicFont,
      color: WHITE,
      opacity: 0.95,
    });

    const award = 'AWARD';

    const awardW =
      regularFont.widthOfTextAtSize(
        award,
        6,
      );

    page.drawText(award, {
      x:
        cx -
        awardW / 2,
      y: pdfCy + 12,
      size: 6,
      font: regularFont,
      color: STAR_GOLD,
      opacity: 0.9,
    });

    this.drawStarsRow(
      page,
      cx,
      cy + 30,
      5,
      3,
      height,
      STAR_GOLD,
    );
  }

  // ============================================
  // STARBURST PATH
  // ============================================

  private buildStarburstPath(
    outerR: number,
    innerR: number,
    points: number,
    cx: number,
    cy: number,
  ): string {
    const total =
      points * 2;

    const parts: string[] = [];

    for (
      let i = 0;
      i < total;
      i++
    ) {
      const r =
        i % 2 === 0
          ? outerR
          : innerR;

      const angle =
        (Math.PI * 2 * i) /
          total -
        Math.PI / 2;

      const x =
        cx +
        r *
          Math.cos(angle);

      const y =
        cy +
        r *
          Math.sin(angle);

      parts.push(
        `${i === 0 ? 'M' : 'L'} ` +
          `${x.toFixed(2)} ` +
          `${y.toFixed(2)}`,
      );
    }

    parts.push('Z');

    return parts.join(' ');
  }

  // ============================================
  // STARS ROW
  // ============================================

  private drawStarsRow(
    page: PDFPage,
    cx: number,
    svgY: number,
    count: number,
    size: number,
    anchorY: number,
    color: RGB,
  ) {
    const spacing =
      size * 3.2;

    const totalW =
      (count - 1) *
      spacing;

    const startX =
      cx -
      totalW / 2;

    for (
      let i = 0;
      i < count;
      i++
    ) {
      const path =
        this.buildStarPath(
          startX +
            i * spacing,
          svgY,
          size,
        );

      page.drawSvgPath(
        path,
        {
          x: 0,
          y: anchorY,
          color,
        },
      );
    }
  }

  // ============================================
  // STAR PATH
  // ============================================

  private buildStarPath(
    cx: number,
    cy: number,
    r: number,
  ): string {
    const innerR =
      r * 0.42;

    const points = 5;

    const total =
      points * 2;

    const parts: string[] = [];

    for (
      let i = 0;
      i < total;
      i++
    ) {
      const radius =
        i % 2 === 0
          ? r
          : innerR;

      const angle =
        (Math.PI * 2 * i) /
          total -
        Math.PI / 2;

      const x =
        cx +
        radius *
          Math.cos(angle);

      const y =
        cy +
        radius *
          Math.sin(angle);

      parts.push(
        `${i === 0 ? 'M' : 'L'} ` +
          `${x.toFixed(2)} ` +
          `${y.toFixed(2)}`,
      );
    }

    parts.push('Z');

    return parts.join(' ');
  }

  // ============================================
  // SIGNATURES
  // ============================================

  private drawSignatures(
    page: PDFPage,
    width: number,
    certificate: any,
    regularFont: PDFFont,
    italicFont: PDFFont,
    boldItalicFont: PDFFont,
  ) {
    const rowY = 115;
    const lineW = 170;

    const leftCx = 155;

    page.drawLine({
      start: {
        x:
          leftCx -
          lineW / 2,
        y: rowY,
      },
      end: {
        x:
          leftCx +
          lineW / 2,
        y: rowY,
      },
      thickness: 0.7,
      color: TEXT_DARK,
      opacity: 0.6,
    });

    this.centerTextInColumn(
      page,
      'SIGNATURE',
      leftCx,
      lineW,
      rowY - 16,
      regularFont,
      10,
      TEXT_DARK,
      0.85,
    );

    this.centerTextInColumn(
      page,
      'Event Organizer',
      leftCx,
      lineW,
      rowY - 30,
      italicFont,
      9,
      TEXT_MUTED,
    );

    const location =
      certificate.event.location ||
      'Location';

    const locW =
      boldItalicFont.widthOfTextAtSize(
        location,
        10,
      );

    page.drawText(location, {
      x:
        (width - locW) / 2,
      y: rowY - 4,
      size: 10,
      font: boldItalicFont,
      color: TEXT_DARK,
      opacity: 0.9,
    });

    const issuedDate =
      new Date(
        certificate.issuedAt,
      ).toLocaleDateString(
        'en-US',
        {
          day: '2-digit',
          month: 'long',
          year: 'numeric',
        },
      );

    this.centerText(
      page,
      issuedDate,
      rowY - 20,
      regularFont,
      10,
      TEXT_MUTED,
    );

    const rightCx =
      width - 155;

    page.drawLine({
      start: {
        x:
          rightCx -
          lineW / 2,
        y: rowY,
      },
      end: {
        x:
          rightCx +
          lineW / 2,
        y: rowY,
      },
      thickness: 0.7,
      color: TEXT_DARK,
      opacity: 0.6,
    });

    this.centerTextInColumn(
      page,
      'SIGNATURE',
      rightCx,
      lineW,
      rowY - 16,
      regularFont,
      10,
      TEXT_DARK,
      0.85,
    );

    this.centerTextInColumn(
      page,
      'EventX Authority',
      rightCx,
      lineW,
      rowY - 30,
      italicFont,
      9,
      TEXT_MUTED,
    );
  }

  // ============================================
  // CENTER TEXT IN COLUMN
  // ============================================

  private centerTextInColumn(
    page: PDFPage,
    text: string,
    cx: number,
    _colW: number,
    y: number,
    font: PDFFont,
    size: number,
    color: RGB,
    opacity = 1,
  ) {
    const w =
      font.widthOfTextAtSize(
        text,
        size,
      );

    page.drawText(text, {
      x: cx - w / 2,
      y,
      size,
      font,
      color,
      opacity,
    });
  }

  // ============================================
  // FOOTER
  // ============================================

  private drawFooter(
    page: PDFPage,
    width: number,
    certificate: any,
    regularFont: PDFFont,
    boldFont: PDFFont,
  ) {
    this.spacedCenteredText(
      page,
      'CERTIFICATE NUMBER',
      62,
      regularFont,
      7,
      TEXT_MUTED,
      4,
      0.7,
    );

    this.spacedCenteredText(
      page,
      certificate.certificateNo,
      48,
      boldFont,
      10,
      NAVY,
      2,
    );
  }
}