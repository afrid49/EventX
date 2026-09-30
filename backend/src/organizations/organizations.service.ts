import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import {
  OrganizationRole,
  UserRole,
} from '../generated/prisma/enums.js';

import { PrismaService } from '../prisma/prisma.service.js';

import { CreateOrganizationDto } from './dto/create-organization.dto.js';
import { UpdateOrganizationDto } from './dto/update-organization.dto.js';
import { AddMemberDto } from './dto/add-member.dto.js';
import { UpdateMemberRoleDto } from './dto/update-member-role.dto.js';

@Injectable()
export class OrganizationsService {
  constructor(
    private readonly prisma: PrismaService,
  ) {}

  // ============================================
  // CREATE ORGANIZATION
  // ============================================

  async create(
    dto: CreateOrganizationDto,
    userId: number,
    userRole: UserRole,
  ) {
    const name = dto.name.trim();
    const slug = dto.slug.trim().toLowerCase();

    const description =
      dto.description?.trim() || null;

    const logo =
      dto.logo?.trim() || null;

    if (!name) {
      throw new ConflictException(
        'Organization name cannot be empty',
      );
    }

    if (!slug) {
      throw new ConflictException(
        'Organization slug cannot be empty',
      );
    }

    const user =
      await this.prisma.user.findUnique({
        where: {
          id: userId,
        },

        select: {
          id: true,
        },
      });

    if (!user) {
      throw new NotFoundException(
        'User not found',
      );
    }

    const existingOrganization =
      await this.prisma.organization.findUnique({
        where: {
          slug,
        },

        select: {
          id: true,
        },
      });

    if (existingOrganization) {
      throw new ConflictException(
        'An organization with this slug already exists',
      );
    }

    const organization =
      await this.prisma.$transaction(
        async (tx) => {
          const createdOrganization =
            await tx.organization.create({
              data: {
                name,
                slug,
                description,
                logo,
              },
            });

          await tx.organizationMember.create({
            data: {
              userId,
              organizationId:
                createdOrganization.id,
              role:
                OrganizationRole.OWNER,
            },
          });

          return createdOrganization;
        },
      );

    return {
      message:
        'Organization created successfully',

      organization: {
        id: organization.id,
        name: organization.name,
        slug: organization.slug,
        description:
          organization.description,
        logo: organization.logo,
        createdAt:
          organization.createdAt,
        updatedAt:
          organization.updatedAt,
      },

      membership: {
        role:
          OrganizationRole.OWNER,
        userId,
      },
    };
  }

  // ============================================
  // GET MY ORGANIZATIONS
  // ============================================

  async findMyOrganizations(
    userId: number,
  ) {
    const memberships =
      await this.prisma.organizationMember.findMany({
        where: {
          userId,
        },

        include: {
          organization: {
            include: {
              _count: {
                select: {
                  members: true,
                  events: true,
                },
              },
            },
          },
        },

        orderBy: {
          joinedAt: 'asc',
        },
      });

    return memberships.map(
      (membership) => ({
        id:
          membership.organization.id,

        name:
          membership.organization.name,

        slug:
          membership.organization.slug,

        description:
          membership.organization.description,

        logo:
          membership.organization.logo,

        createdAt:
          membership.organization.createdAt,

        updatedAt:
          membership.organization.updatedAt,

        role:
          membership.role,

        joinedAt:
          membership.joinedAt,

        counts: {
          members:
            membership.organization
              ._count.members,

          events:
            membership.organization
              ._count.events,
        },
      }),
    );
  }

  // ============================================
  // GET ONE ORGANIZATION
  // ============================================

  async findOne(
    organizationId: number,
    userId: number,
    userRole: UserRole,
  ) {
    const organization =
      await this.prisma.organization.findUnique({
        where: {
          id: organizationId,
        },

        include: {
          _count: {
            select: {
              members: true,
              events: true,
            },
          },
        },
      });

    if (!organization) {
      throw new NotFoundException(
        'Organization not found',
      );
    }

    if (
      userRole ===
      UserRole.SUPER_ADMIN
    ) {
      return {
        ...organization,

        membership: {
          role: 'SUPER_ADMIN',
          joinedAt: null,
        },
      };
    }

    const membership =
      await this.getMembership(
        organizationId,
        userId,
      );

    if (!membership) {
      throw new ForbiddenException(
        'You are not a member of this organization',
      );
    }

    return {
      ...organization,

      membership: {
        role:
          membership.role,

        joinedAt:
          membership.joinedAt,
      },
    };
  }

  // ============================================
  // UPDATE ORGANIZATION
  // ============================================

  async update(
    organizationId: number,
    dto: UpdateOrganizationDto,
    userId: number,
    userRole: UserRole,
  ) {
    await this.requireOrganizationAdmin(
      organizationId,
      userId,
      userRole,
    );

    const organization =
      await this.prisma.organization.findUnique({
        where: {
          id: organizationId,
        },
      });

    if (!organization) {
      throw new NotFoundException(
        'Organization not found',
      );
    }

    const name =
      dto.name !== undefined
        ? dto.name.trim()
        : organization.name;

    const description =
      dto.description !== undefined
        ? dto.description.trim() || null
        : organization.description;

    const logo =
      dto.logo !== undefined
        ? dto.logo.trim() || null
        : organization.logo;

    if (!name) {
      throw new ConflictException(
        'Organization name cannot be empty',
      );
    }

    return this.prisma.organization.update({
      where: {
        id: organizationId,
      },

      data: {
        name,
        description,
        logo,
      },

      include: {
        _count: {
          select: {
            members: true,
            events: true,
          },
        },
      },
    });
  }

  // ============================================
  // DELETE ORGANIZATION
  // ============================================

  async remove(
    organizationId: number,
    userId: number,
    userRole: UserRole,
  ) {
    if (
      userRole !==
      UserRole.SUPER_ADMIN
    ) {
      const membership =
        await this.getMembership(
          organizationId,
          userId,
        );

      if (!membership) {
        throw new ForbiddenException(
          'You are not a member of this organization',
        );
      }

      if (
        membership.role !==
        OrganizationRole.OWNER
      ) {
        throw new ForbiddenException(
          'Only the organization owner can delete the organization',
        );
      }
    }

    const organization =
      await this.prisma.organization.findUnique({
        where: {
          id: organizationId,
        },

        select: {
          id: true,
        },
      });

    if (!organization) {
      throw new NotFoundException(
        'Organization not found',
      );
    }

    await this.prisma.organization.delete({
      where: {
        id: organizationId,
      },
    });

    return {
      message:
        'Organization deleted successfully',
    };
  }

  // ============================================
  // GET ORGANIZATION MEMBERS
  // ============================================

  async findMembers(
    organizationId: number,
    userId: number,
    userRole: UserRole,
  ) {
    await this.requireOrganizationMember(
      organizationId,
      userId,
      userRole,
    );

    return this.prisma.organizationMember.findMany({
      where: {
        organizationId,
      },

      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            avatar: true,
            role: true,
            createdAt: true,
          },
        },
      },

      orderBy: [
        {
          role: 'asc',
        },
        {
          joinedAt: 'asc',
        },
      ],
    });
  }

  // ============================================
  // ADD MEMBER
  // ============================================

  async addMember(
    organizationId: number,
    dto: AddMemberDto,
    userId: number,
    userRole: UserRole,
  ) {
    const currentMembership =
      await this.requireOrganizationAdmin(
        organizationId,
        userId,
        userRole,
      );

    if (
      dto.role ===
      OrganizationRole.OWNER
    ) {
      throw new ForbiddenException(
        'OWNER role can only be assigned through ownership transfer',
      );
    }

    const email =
      dto.email.trim().toLowerCase();

    const user =
      await this.prisma.user.findUnique({
        where: {
          email,
        },

        select: {
          id: true,
          name: true,
          email: true,
          avatar: true,
          role: true,
        },
      });

    if (!user) {
      throw new NotFoundException(
        'No registered user exists with this email address',
      );
    }

    if (
      user.id === userId
    ) {
      throw new ConflictException(
        'You are already a member of this organization',
      );
    }

    const existingMembership =
      await this.prisma.organizationMember.findUnique({
        where: {
          userId_organizationId: {
            userId:
              user.id,
            organizationId,
          },
        },
      });

    if (existingMembership) {
      throw new ConflictException(
        'User is already a member of this organization',
      );
    }

    if (
      userRole !==
        UserRole.SUPER_ADMIN &&
      currentMembership.role ===
        OrganizationRole.ADMIN &&
      dto.role ===
        OrganizationRole.ADMIN
    ) {
      throw new ForbiddenException(
        'An ADMIN can only add ORGANIZER, STAFF, or PARTICIPANT members',
      );
    }

    const membership =
      await this.prisma.organizationMember.create({
        data: {
          userId:
            user.id,

          organizationId,

          role:
            dto.role,
        },

        include: {
          user: {
            select: {
              id: true,
              name: true,
              email: true,
              avatar: true,
              role: true,
            },
          },
        },
      });

    return {
      message:
        'Member added successfully',

      membership,
    };
  }

  // ============================================
  // UPDATE MEMBER ROLE
  // ============================================

  async updateMemberRole(
    organizationId: number,
    memberUserId: number,
    dto: UpdateMemberRoleDto,
    userId: number,
    userRole: UserRole,
  ) {
    const currentMembership =
      await this.requireOrganizationAdmin(
        organizationId,
        userId,
        userRole,
      );

    if (
      dto.role ===
      OrganizationRole.OWNER
    ) {
      throw new ForbiddenException(
        'OWNER role can only be assigned through ownership transfer',
      );
    }

    const targetMembership =
      await this.prisma.organizationMember.findUnique({
        where: {
          userId_organizationId: {
            userId:
              memberUserId,
            organizationId,
          },
        },

        include: {
          user: {
            select: {
              id: true,
              name: true,
              email: true,
              avatar: true,
            },
          },
        },
      });

    if (!targetMembership) {
      throw new NotFoundException(
        'Organization member not found',
      );
    }

    // ==========================================
    // OWNER PROTECTION
    // ==========================================

    if (
      targetMembership.role ===
      OrganizationRole.OWNER
    ) {
      throw new ForbiddenException(
        'The organization owner role cannot be changed. Transfer ownership first.',
      );
    }

    // ==========================================
    // SELF ROLE CHANGE PROTECTION
    // ==========================================

    if (
      memberUserId === userId &&
      userRole !==
        UserRole.SUPER_ADMIN
    ) {
      throw new ForbiddenException(
        'You cannot change your own organization role',
      );
    }

    // ==========================================
    // ADMIN RESTRICTIONS
    // ==========================================

    if (
      userRole !==
        UserRole.SUPER_ADMIN &&
      currentMembership.role ===
        OrganizationRole.ADMIN
    ) {
      if (
        targetMembership.role ===
        OrganizationRole.ADMIN
      ) {
        throw new ForbiddenException(
          'An ADMIN cannot change another ADMIN role',
        );
      }

      if (
        dto.role ===
        OrganizationRole.ADMIN
      ) {
        throw new ForbiddenException(
          'An ADMIN cannot promote a member to ADMIN',
        );
      }
    }

    // ==========================================
    // UPDATE ROLE
    // ==========================================

    const updatedMembership =
      await this.prisma.organizationMember.update({
        where: {
          userId_organizationId: {
            userId:
              memberUserId,
            organizationId,
          },
        },

        data: {
          role:
            dto.role,
        },

        include: {
          user: {
            select: {
              id: true,
              name: true,
              email: true,
              avatar: true,
            },
          },
        },
      });

    return {
      message:
        'Member role updated successfully',

      membership:
        updatedMembership,
    };
  }

  // ============================================
  // TRANSFER OWNERSHIP
  // ============================================

  async transferOwnership(
    organizationId: number,
    newOwnerUserId: number,
    userId: number,
    userRole: UserRole,
  ) {
    if (
      newOwnerUserId === userId &&
      userRole !==
        UserRole.SUPER_ADMIN
    ) {
      throw new ConflictException(
        'You are already the organization owner',
      );
    }

    const organization =
      await this.prisma.organization.findUnique({
        where: {
          id: organizationId,
        },

        select: {
          id: true,
          name: true,
        },
      });

    if (!organization) {
      throw new NotFoundException(
        'Organization not found',
      );
    }

    // ==========================================
    // VERIFY CURRENT OWNER
    // ==========================================

    if (
      userRole !==
      UserRole.SUPER_ADMIN
    ) {
      const currentMembership =
        await this.getMembership(
          organizationId,
          userId,
        );

      if (!currentMembership) {
        throw new ForbiddenException(
          'You are not a member of this organization',
        );
      }

      if (
        currentMembership.role !==
        OrganizationRole.OWNER
      ) {
        throw new ForbiddenException(
          'Only the organization owner can transfer ownership',
        );
      }
    }

    // ==========================================
    // VERIFY TARGET MEMBER
    // ==========================================

    const targetMembership =
      await this.prisma.organizationMember.findUnique({
        where: {
          userId_organizationId: {
            userId:
              newOwnerUserId,
            organizationId,
          },
        },

        include: {
          user: {
            select: {
              id: true,
              name: true,
              email: true,
              avatar: true,
            },
          },
        },
      });

    if (!targetMembership) {
      throw new NotFoundException(
        'The new owner must already be a member of the organization',
      );
    }

    if (
      targetMembership.role ===
      OrganizationRole.OWNER
    ) {
      throw new ConflictException(
        'This member is already an owner',
      );
    }

    // ==========================================
    // FIND CURRENT OWNER
    // ==========================================

    const currentOwner =
      await this.prisma.organizationMember.findFirst({
        where: {
          organizationId,

          role:
            OrganizationRole.OWNER,
        },
      });

    if (!currentOwner) {
      throw new ConflictException(
        'The organization does not have a valid owner',
      );
    }

    // ==========================================
    // TRANSFER OWNERSHIP
    // ==========================================

    const result =
      await this.prisma.$transaction(
        async (tx) => {
          await tx.organizationMember.update({
            where: {
              id:
                currentOwner.id,
            },

            data: {
              role:
                OrganizationRole.ADMIN,
            },
          });

          const newOwner =
            await tx.organizationMember.update({
              where: {
                id:
                  targetMembership.id,
              },

              data: {
                role:
                  OrganizationRole.OWNER,
              },

              include: {
                user: {
                  select: {
                    id: true,
                    name: true,
                    email: true,
                    avatar: true,
                  },
                },
              },
            });

          return newOwner;
        },
      );

    return {
      message:
        'Organization ownership transferred successfully',

      previousOwner: {
        userId:
          currentOwner.userId,

        role:
          OrganizationRole.ADMIN,
      },

      newOwner: {
        userId:
          result.userId,

        role:
          OrganizationRole.OWNER,

        user:
          result.user,
      },
    };
  }

  // ============================================
  // REMOVE MEMBER
  // ============================================

  async removeMember(
    organizationId: number,
    memberUserId: number,
    userId: number,
    userRole: UserRole,
  ) {
    const currentMembership =
      await this.requireOrganizationAdmin(
        organizationId,
        userId,
        userRole,
      );

    const targetMembership =
      await this.prisma.organizationMember.findUnique({
        where: {
          userId_organizationId: {
            userId:
              memberUserId,
            organizationId,
          },
        },

        include: {
          user: {
            select: {
              id: true,
              name: true,
              email: true,
            },
          },
        },
      });

    if (!targetMembership) {
      throw new NotFoundException(
        'Organization member not found',
      );
    }

    // ==========================================
    // SELF REMOVAL PROTECTION
    // ==========================================

    if (
      memberUserId === userId &&
      userRole !==
        UserRole.SUPER_ADMIN
    ) {
      throw new ForbiddenException(
        'You cannot remove yourself using this endpoint',
      );
    }

    // ==========================================
    // OWNER PROTECTION
    // ==========================================

    if (
      targetMembership.role ===
      OrganizationRole.OWNER
    ) {
      throw new ForbiddenException(
        'The organization owner cannot be removed. Transfer ownership first.',
      );
    }

    // ==========================================
    // ADMIN RESTRICTION
    // ==========================================

    if (
      userRole !==
        UserRole.SUPER_ADMIN &&
      currentMembership.role ===
        OrganizationRole.ADMIN &&
      targetMembership.role ===
        OrganizationRole.ADMIN
    ) {
      throw new ForbiddenException(
        'An ADMIN cannot remove another ADMIN',
      );
    }

    await this.prisma.organizationMember.delete({
      where: {
        userId_organizationId: {
          userId:
            memberUserId,
          organizationId,
        },
      },
    });

    return {
      message:
        'Member removed successfully',
    };
  }

  // ============================================
  // GET MEMBERSHIP
  // ============================================

  private async getMembership(
    organizationId: number,
    userId: number,
  ) {
    return this.prisma.organizationMember.findUnique({
      where: {
        userId_organizationId: {
          userId,
          organizationId,
        },
      },

      select: {
        id: true,
        userId: true,
        organizationId: true,
        role: true,
        joinedAt: true,
      },
    });
  }

  // ============================================
  // REQUIRE ORGANIZATION MEMBER
  // ============================================

  private async requireOrganizationMember(
    organizationId: number,
    userId: number,
    userRole: UserRole,
  ) {
    if (
      userRole ===
      UserRole.SUPER_ADMIN
    ) {
      return {
        role: 'SUPER_ADMIN',
      };
    }

    const membership =
      await this.getMembership(
        organizationId,
        userId,
      );

    if (!membership) {
      throw new ForbiddenException(
        'You are not a member of this organization',
      );
    }

    return membership;
  }

  // ============================================
  // REQUIRE ORGANIZATION ADMIN
  // ============================================

  private async requireOrganizationAdmin(
    organizationId: number,
    userId: number,
    userRole: UserRole,
  ) {
    if (
      userRole ===
      UserRole.SUPER_ADMIN
    ) {
      return {
        role: 'SUPER_ADMIN',
      };
    }

    const membership =
      await this.getMembership(
        organizationId,
        userId,
      );

    if (!membership) {
      throw new ForbiddenException(
        'You are not a member of this organization',
      );
    }

    if (
      membership.role !==
        OrganizationRole.OWNER &&
      membership.role !==
        OrganizationRole.ADMIN
    ) {
      throw new ForbiddenException(
        'Only the organization OWNER or ADMIN can perform this action',
      );
    }

    return membership;
  }
}
