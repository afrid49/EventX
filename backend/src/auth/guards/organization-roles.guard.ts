import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';

import { Reflector } from '@nestjs/core';

import {
  OrganizationRole,
  UserRole,
} from '../../generated/prisma/enums.js';

import { PrismaService } from '../../prisma/prisma.service.js';

import {
  ORGANIZATION_ROLES_KEY,
} from '../decorators/organization-roles.decorator.js';

@Injectable()
export class OrganizationRolesGuard
  implements CanActivate
{
  constructor(
    private readonly reflector: Reflector,
    private readonly prisma: PrismaService,
  ) {}

  async canActivate(
    context: ExecutionContext,
  ): Promise<boolean> {
    const requiredRoles =
      this.reflector.getAllAndOverride<
        OrganizationRole[]
      >(
        ORGANIZATION_ROLES_KEY,
        [
          context.getHandler(),
          context.getClass(),
        ],
      );

    if (
      !requiredRoles ||
      requiredRoles.length === 0
    ) {
      return true;
    }

    const request =
      context.switchToHttp().getRequest();

    const user = request.user;

    if (!user) {
      throw new ForbiddenException(
        'User is not authenticated',
      );
    }

    if (
      user.role === UserRole.SUPER_ADMIN
    ) {
      return true;
    }

    const organizationId =
      this.getOrganizationId(request);

    if (!organizationId) {
      throw new ForbiddenException(
        'Organization ID is required',
      );
    }

    const membership =
      await this.prisma.organizationMember.findUnique(
        {
          where: {
            userId_organizationId: {
              userId: user.id,
              organizationId,
            },
          },
        },
      );

    if (!membership) {
      throw new ForbiddenException(
        'You are not a member of this organization',
      );
    }

    if (
      !requiredRoles.includes(
        membership.role,
      )
    ) {
      throw new ForbiddenException(
        'You do not have permission in this organization',
      );
    }

    request.organization = {
      id: organizationId,
      role: membership.role,
    };

    return true;
  }

  private getOrganizationId(
    request: any,
  ): number | null {
    const paramOrganizationId =
      request.params?.organizationId;

    if (paramOrganizationId) {
      const organizationId =
        Number(paramOrganizationId);

      if (
        Number.isInteger(
          organizationId,
        ) &&
        organizationId > 0
      ) {
        return organizationId;
      }
    }

    const paramOrgId =
      request.params?.orgId;

    if (paramOrgId) {
      const organizationId =
        Number(paramOrgId);

      if (
        Number.isInteger(
          organizationId,
        ) &&
        organizationId > 0
      ) {
        return organizationId;
      }
    }

    const header =
      request.headers?.[
        'x-organization-id'
      ];

    if (header) {
      const organizationId =
        Number(header);

      if (
        Number.isInteger(
          organizationId,
        ) &&
        organizationId > 0
      ) {
        return organizationId;
      }
    }

    return null;
  }
}
