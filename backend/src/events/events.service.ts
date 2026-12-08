
import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';

import type { UploadApiResponse } from 'cloudinary';

import {
  EventStatus,
  EventVisibility,
  OrganizationRole,
  RegistrationStatus,
  UserRole,
} from '../generated/prisma/enums.js';

import { PrismaService } from '../prisma/prisma.service.js';
import { AuthorizationService } from '../auth/authorization.service.js';
import { CloudinaryService } from '../cloudinary/cloudinary.service.js';

import { CreateEventDto } from './dto/create-event.dto.js';
import { UpdateEventDto } from './dto/update-event.dto.js';

interface RequestingUser {
  id: number;
  role: UserRole;
}

@Injectable()
export class EventsService {
  private readonly logger = new Logger(EventsService.name);

  private readonly maxImageSize = 5 * 1024 * 1024;

  private readonly allowedImageTypes = new Set([
    'image/jpeg',
    'image/png',
    'image/webp',
  ]);

  constructor(
    private readonly prisma: PrismaService,
    private readonly authorization: AuthorizationService,
    private readonly cloudinary: CloudinaryService,
  ) {}

  // ============================================
  // IMAGE MANAGEMENT
  // ============================================

  private async uploadEventImage(
    file?: Express.Multer.File,
    imageUrl?: string | null,
  ): Promise<UploadApiResponse | null> {
    const normalizedUrl = imageUrl?.trim() || null;

    if (file && normalizedUrl) {
      throw new BadRequestException(
        'Upload an image file or provide an image URL, not both.',
      );
    }

    if (!file && !normalizedUrl) {
      return null;
    }

    if (file) {
      if (!this.allowedImageTypes.has(file.mimetype)) {
        throw new BadRequestException(
          'Only JPEG, PNG, and WebP images are allowed.',
        );
      }

      if (!file.buffer || file.size <= 0) {
        throw new BadRequestException('Invalid image file.');
      }

      if (file.size > this.maxImageSize) {
        throw new BadRequestException(
          'Image size cannot exceed 5 MB.',
        );
      }

      try {
        return await this.cloudinary.uploadBuffer(
          file.buffer,
          file.mimetype,
        );
      } catch (error) {
        this.logger.error(
          'Event image upload failed.',
          error instanceof Error ? error.stack : undefined,
        );

        throw new ServiceUnavailableException(
          'Unable to upload the event image. Please try again.',
        );
      }
    }

    try {
      return await this.cloudinary.importFromUrl(normalizedUrl!);
    } catch (error) {
      this.logger.error(
        'Event image URL import failed.',
        error instanceof Error ? error.stack : undefined,
      );

      throw new BadRequestException(
        'Unable to import the image. Please check the image URL.',
      );
    }
  }

  private async cleanupCloudinaryImage(
    publicId?: string | null,
  ): Promise<void> {
    if (!publicId) {
      return;
    }

    try {
      await this.cloudinary.delete(publicId);
    } catch (error) {
      this.logger.error(
        `Failed to delete Cloudinary image: ${publicId}`,
        error instanceof Error ? error.stack : undefined,
      );
    }
  }

  private validateEventDetails(
    title: string,
    description: string,
    startDate: Date,
    endDate: Date,
  ): void {
    if (title.length < 3 || title.length > 200) {
      throw new BadRequestException(
        'Event title must contain between 3 and 200 characters.',
      );
    }

    if (
      description.length < 10 ||
      description.length > 5000
    ) {
      throw new BadRequestException(
        'Event description must contain between 10 and 5000 characters.',
      );
    }

    if (
      Number.isNaN(startDate.getTime()) ||
      Number.isNaN(endDate.getTime())
    ) {
      throw new BadRequestException('Invalid event date.');
    }

    if (endDate <= startDate) {
      throw new BadRequestException(
        'End date must be after start date.',
      );
    }
  }

  // ============================================
  // CREATE
  // ============================================

  async create(
    dto: CreateEventDto,
    userId: number,
    userRole: UserRole,
    imageFile?: Express.Multer.File,
  ) {
    const title = dto.title.trim();
    const description = dto.description.trim();
    const startDate = new Date(dto.startDate);
    const endDate = new Date(dto.endDate);

    this.validateEventDetails(
      title,
      description,
      startDate,
      endDate,
    );

    if (startDate <= new Date()) {
      throw new BadRequestException(
        'Event start date must be in the future.',
      );
    }

    const organization = await this.prisma.organization.findFirst({
      where: {
        id: dto.organizationId,
        deletedAt: null,
      },
      select: {
        id: true,
      },
    });

    if (!organization) {
      throw new NotFoundException('Organization not found.');
    }

    if (userRole !== UserRole.SUPER_ADMIN) {
      await this.authorization.requireOrganizationRole(
        userId,
        userRole,
        dto.organizationId,
        [
          OrganizationRole.OWNER,
          OrganizationRole.ADMIN,
          OrganizationRole.ORGANIZER,
        ],
      );
    }

    const uploadedImage = await this.uploadEventImage(
      imageFile,
      dto.image,
    );

    try {
      return await this.prisma.event.create({
        data: {
          title,
          description,
          location: dto.location?.trim() || null,
          image: uploadedImage?.secure_url ?? null,
          imagePublicId: uploadedImage?.public_id ?? null,
          startDate,
          endDate,
          organizationId: dto.organizationId,
          organizerId: userId,
          status: EventStatus.DRAFT,
          visibility:
            dto.visibility ?? EventVisibility.PUBLIC,
          capacity: dto.capacity ?? null,
        },
        include: {
          organization: {
            select: {
              id: true,
              name: true,
              slug: true,
            },
          },
          organizer: {
            select: {
              id: true,
              name: true,
              email: true,
            },
          },
        },
      });
    } catch (error) {
      await this.cleanupCloudinaryImage(
        uploadedImage?.public_id,
      );

      throw error;
    }
  }

  // ============================================
  // PUBLIC LIST
  // ============================================

  async findAll() {
    return this.prisma.event.findMany({
      where: {
        deletedAt: null,
        visibility: EventVisibility.PUBLIC,
        status: {
          in: [
            EventStatus.PUBLISHED,
            EventStatus.ONGOING,
          ],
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
        organizer: {
          select: {
            id: true,
            name: true,
          },
        },
        _count: {
          select: {
            registrations: {
              where: {
                deletedAt: null,
                status: {
                  not: RegistrationStatus.CANCELLED,
                },
              },
            },
          },
        },
      },
      orderBy: {
        startDate: 'asc',
      },
    });
  }

  // ============================================
  // VISIBLE TO USER
  // ============================================

  async findVisibleToUser(
    userId: number,
    userRole: UserRole,
  ) {
    if (userRole === UserRole.SUPER_ADMIN) {
      return this.prisma.event.findMany({
        where: {
          deletedAt: null,
          status: {
            in: [
              EventStatus.PUBLISHED,
              EventStatus.ONGOING,
            ],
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
          organizer: {
            select: {
              id: true,
              name: true,
            },
          },
          _count: {
            select: {
              registrations: {
                where: {
                  deletedAt: null,
                  status: {
                    not: RegistrationStatus.CANCELLED,
                  },
                },
              },
            },
          },
        },
        orderBy: {
          startDate: 'asc',
        },
      });
    }

    const memberships =
      await this.prisma.organizationMember.findMany({
        where: {
          userId,
        },
        select: {
          organizationId: true,
        },
      });

    const organizationIds = memberships.map(
      (membership) => membership.organizationId,
    );

    return this.prisma.event.findMany({
      where: {
        deletedAt: null,
        status: {
          in: [
            EventStatus.PUBLISHED,
            EventStatus.ONGOING,
          ],
        },
        OR: [
          {
            visibility: EventVisibility.PUBLIC,
          },
          {
            visibility: EventVisibility.UNLISTED,
          },
          {
            visibility: EventVisibility.PRIVATE,
            organizationId: {
              in: organizationIds,
            },
          },
        ],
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
        organizer: {
          select: {
            id: true,
            name: true,
          },
        },
        _count: {
          select: {
            registrations: {
              where: {
                deletedAt: null,
                status: {
                  not: RegistrationStatus.CANCELLED,
                },
              },
            },
          },
        },
      },
      orderBy: {
        startDate: 'asc',
      },
    });
  }

  // ============================================
  // SINGLE EVENT
  // ============================================

  async findOne(
    eventId: number,
    user?: RequestingUser,
  ) {
    const event = await this.prisma.event.findFirst({
      where: {
        id: eventId,
        deletedAt: null,
      },
      include: {
        organization: {
          select: {
            id: true,
            name: true,
            slug: true,
            description: true,
            logo: true,
          },
        },
        organizer: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
        _count: {
          select: {
            registrations: {
              where: {
                deletedAt: null,
                status: {
                  not: RegistrationStatus.CANCELLED,
                },
              },
            },
          },
        },
      },
    });

    if (!event) {
      throw new NotFoundException('Event not found.');
    }

    const publiclyVisible =
      event.status === EventStatus.PUBLISHED ||
      event.status === EventStatus.ONGOING;

    if (user) {
      if (user.role === UserRole.SUPER_ADMIN) {
        return event;
      }

      const membership =
        await this.prisma.organizationMember.findUnique({
          where: {
            userId_organizationId: {
              userId: user.id,
              organizationId: event.organizationId,
            },
          },
        });

      if (membership) {
        return event;
      }
    }

    if (!publiclyVisible) {
      throw new NotFoundException('Event not found.');
    }

    if (
      event.visibility === EventVisibility.PUBLIC ||
      event.visibility === EventVisibility.UNLISTED
    ) {
      return event;
    }

    throw new NotFoundException('Event not found.');
  }

  // ============================================
  // UPDATE
  // ============================================

  async update(
    eventId: number,
    dto: UpdateEventDto,
    userId: number,
    userRole: UserRole,
    imageFile?: Express.Multer.File,
  ) {
    const event =
      await this.authorization.requireEventManagement(
        eventId,
        userId,
        userRole,
      );

    if (event.status === EventStatus.CANCELLED) {
      throw new BadRequestException(
        'Cancelled events cannot be updated.',
      );
    }

    if (event.status === EventStatus.ONGOING) {
      throw new BadRequestException(
        'Ongoing events cannot be updated.',
      );
    }

    if (event.status === EventStatus.COMPLETED) {
      throw new BadRequestException(
        'Completed events cannot be updated.',
      );
    }

    const title =
      dto.title !== undefined
        ? dto.title.trim()
        : event.title;

    const description =
      dto.description !== undefined
        ? dto.description.trim()
        : event.description;

    const startDate =
      dto.startDate !== undefined
        ? new Date(dto.startDate)
        : event.startDate;

    const endDate =
      dto.endDate !== undefined
        ? new Date(dto.endDate)
        : event.endDate;

    this.validateEventDetails(
      title,
      description,
      startDate,
      endDate,
    );

    const datesChanged =
      startDate.getTime() !== event.startDate.getTime() ||
      endDate.getTime() !== event.endDate.getTime();

    if (
      event.status === EventStatus.DRAFT &&
      startDate <= new Date()
    ) {
      throw new BadRequestException(
        'Event start date must be in the future.',
      );
    }

    if (
      datesChanged &&
      event.status === EventStatus.PUBLISHED
    ) {
      const registrationCount =
        await this.prisma.registration.count({
          where: {
            eventId,
            deletedAt: null,
            status: {
              not: RegistrationStatus.CANCELLED,
            },
          },
        });

      if (registrationCount > 0) {
        throw new BadRequestException(
          'Event dates cannot be changed after participants have registered.',
        );
      }

      if (startDate <= new Date()) {
        throw new BadRequestException(
          'Published event start date must be in the future.',
        );
      }
    }

    if (
      dto.capacity !== undefined &&
      dto.capacity !== null
    ) {
      const currentCount =
        await this.prisma.registration.count({
          where: {
            eventId,
            deletedAt: null,
            status: {
              not: RegistrationStatus.CANCELLED,
            },
          },
        });

      if (dto.capacity < currentCount) {
        throw new BadRequestException(
          `Capacity cannot be lower than the current ${currentCount} registrations.`,
        );
      }
    }

    const imageWasProvided =
      imageFile !== undefined ||
      dto.image !== undefined;

    const removeImage =
      !imageFile &&
      dto.image !== undefined &&
      dto.image.trim() === '';

    let uploadedImage: UploadApiResponse | null = null;

    if (imageFile || (dto.image && dto.image.trim())) {
      uploadedImage = await this.uploadEventImage(
        imageFile,
        dto.image,
      );
    }

    let updatedEvent: Awaited<
      ReturnType<typeof this.prisma.event.update>
    >;

    try {
      updatedEvent = await this.prisma.event.update({
        where: {
          id: eventId,
        },
        data: {
          title,
          description,
          location:
            dto.location !== undefined
              ? dto.location.trim() || null
              : event.location,
          ...(imageWasProvided
            ? {
                image: uploadedImage?.secure_url ?? null,
                imagePublicId:
                  uploadedImage?.public_id ?? null,
              }
            : {}),
          ...(removeImage
            ? {
                image: null,
                imagePublicId: null,
              }
            : {}),
          startDate,
          endDate,
          visibility:
            dto.visibility ?? event.visibility,
          capacity:
            dto.capacity !== undefined
              ? dto.capacity
              : event.capacity,
        },
        include: {
          organization: {
            select: {
              id: true,
              name: true,
              slug: true,
            },
          },
          organizer: {
            select: {
              id: true,
              name: true,
              email: true,
            },
          },
        },
      });
    } catch (error) {
      await this.cleanupCloudinaryImage(
        uploadedImage?.public_id,
      );

      throw error;
    }

    if (
      imageWasProvided &&
      event.imagePublicId &&
      event.imagePublicId !== uploadedImage?.public_id
    ) {
      await this.cleanupCloudinaryImage(
        event.imagePublicId,
      );
    }

    return updatedEvent;
  }

  // ============================================
  // PUBLISH
  // ============================================

  async publish(
    eventId: number,
    userId: number,
    userRole: UserRole,
  ) {
    const event =
      await this.authorization.requireEventManagement(
        eventId,
        userId,
        userRole,
      );

    if (event.status !== EventStatus.DRAFT) {
      throw new BadRequestException(
        `Event cannot be published because its current status is ${event.status}.`,
      );
    }

    const now = new Date();

    if (event.startDate <= now) {
      throw new BadRequestException(
        'An event that has already started cannot be published.',
      );
    }

    if (event.endDate <= event.startDate) {
      throw new BadRequestException(
        'End date must be after start date.',
      );
    }

    return this.prisma.event.update({
      where: {
        id: eventId,
      },
      data: {
        status: EventStatus.PUBLISHED,
      },
      include: {
        organization: {
          select: {
            id: true,
            name: true,
            slug: true,
          },
        },
        organizer: {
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
  // CANCEL
  // ============================================

  async cancel(
    eventId: number,
    userId: number,
    userRole: UserRole,
    reason?: string,
  ) {
    const event =
      await this.authorization.requireEventManagement(
        eventId,
        userId,
        userRole,
      );

    if (event.status === EventStatus.CANCELLED) {
      throw new BadRequestException(
        'Event is already cancelled.',
      );
    }

    if (event.status === EventStatus.COMPLETED) {
      throw new BadRequestException(
        'Completed events cannot be cancelled.',
      );
    }

    return this.prisma.event.update({
      where: {
        id: eventId,
      },
      data: {
        status: EventStatus.CANCELLED,
        cancelledAt: new Date(),
        cancelledByUserId: userId,
        cancellationReason: reason?.trim() || null,
      },
      include: {
        organization: {
          select: {
            id: true,
            name: true,
            slug: true,
          },
        },
        organizer: {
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
  // DELETE DRAFT
  // ============================================

  async remove(
    eventId: number,
    userId: number,
    userRole: UserRole,
  ) {
    const event =
      await this.authorization.requireEventManagement(
        eventId,
        userId,
        userRole,
      );

    if (event.status !== EventStatus.DRAFT) {
      throw new BadRequestException(
        'Only draft events can be permanently deleted. Published events should be cancelled instead.',
      );
    }

    await this.prisma.event.delete({
      where: {
        id: eventId,
      },
    });

    await this.cleanupCloudinaryImage(
      event.imagePublicId,
    );

    return {
      message: 'Event deleted successfully.',
    };
  }

  // ============================================
  // MY EVENTS
  // ============================================

  async findMyEvents(
    userId: number,
    userRole: UserRole,
  ) {
    if (userRole === UserRole.SUPER_ADMIN) {
      return this.prisma.event.findMany({
        where: {
          deletedAt: null,
        },
        include: {
          organization: {
            select: {
              id: true,
              name: true,
              slug: true,
            },
          },
          organizer: {
            select: {
              id: true,
              name: true,
              email: true,
            },
          },
          _count: {
            select: {
              registrations: {
                where: {
                  deletedAt: null,
                  status: {
                    not: RegistrationStatus.CANCELLED,
                  },
                },
              },
            },
          },
        },
        orderBy: {
          startDate: 'asc',
        },
      });
    }

    const memberships =
      await this.prisma.organizationMember.findMany({
        where: {
          userId,
          role: {
            in: [
              OrganizationRole.OWNER,
              OrganizationRole.ADMIN,
              OrganizationRole.ORGANIZER,
            ],
          },
        },
        select: {
          organizationId: true,
          role: true,
        },
      });

    if (memberships.length === 0) {
      return [];
    }

    const manageableOrganizationIds = memberships
      .filter(
        (membership) =>
          membership.role === OrganizationRole.OWNER ||
          membership.role === OrganizationRole.ADMIN,
      )
      .map((membership) => membership.organizationId);

    const organizerOrganizationIds = memberships
      .filter(
        (membership) =>
          membership.role === OrganizationRole.ORGANIZER,
      )
      .map((membership) => membership.organizationId);

    const conditions = [];

    if (manageableOrganizationIds.length > 0) {
      conditions.push({
        organizationId: {
          in: manageableOrganizationIds,
        },
      });
    }

    if (organizerOrganizationIds.length > 0) {
      conditions.push({
        organizationId: {
          in: organizerOrganizationIds,
        },
        organizerId: userId,
      });
    }

    if (conditions.length === 0) {
      return [];
    }

    return this.prisma.event.findMany({
      where: {
        deletedAt: null,
        OR: conditions,
      },
      include: {
        organization: {
          select: {
            id: true,
            name: true,
            slug: true,
          },
        },
        organizer: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
        _count: {
          select: {
            registrations: {
              where: {
                deletedAt: null,
                status: {
                  not: RegistrationStatus.CANCELLED,
                },
              },
            },
          },
        },
      },
      orderBy: {
        startDate: 'asc',
      },
    });
  }
}
