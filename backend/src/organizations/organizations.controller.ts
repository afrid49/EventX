import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Request,
  UseGuards,
} from '@nestjs/common';

import { OrganizationsService } from './organizations.service.js';

import { CreateOrganizationDto } from './dto/create-organization.dto.js';
import { UpdateOrganizationDto } from './dto/update-organization.dto.js';
import { AddMemberDto } from './dto/add-member.dto.js';
import { UpdateMemberRoleDto } from './dto/update-member-role.dto.js';

import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { UserRole } from '../generated/prisma/enums.js';

interface AuthenticatedRequest {
  user: {
    id: number;
    email: string;
    role: UserRole;
  };
}

@Controller('organizations')
@UseGuards(JwtAuthGuard)
export class OrganizationsController {
  constructor(
    private readonly organizationsService: OrganizationsService,
  ) {}

  @Post()
  create(
    @Body()
    createOrganizationDto: CreateOrganizationDto,

    @Request()
    req: AuthenticatedRequest,
  ) {
    return this.organizationsService.create(
      createOrganizationDto,
      req.user.id,
      req.user.role,
    );
  }

  @Get('my')
  findMyOrganizations(
    @Request()
    req: AuthenticatedRequest,
  ) {
    return this.organizationsService.findMyOrganizations(
      req.user.id,
    );
  }

  @Get(':id')
  findOne(
    @Param(
      'id',
      ParseIntPipe,
    )
    id: number,

    @Request()
    req: AuthenticatedRequest,
  ) {
    return this.organizationsService.findOne(
      id,
      req.user.id,
      req.user.role,
    );
  }

  @Patch(':id')
  update(
    @Param(
      'id',
      ParseIntPipe,
    )
    id: number,

    @Body()
    updateOrganizationDto: UpdateOrganizationDto,

    @Request()
    req: AuthenticatedRequest,
  ) {
    return this.organizationsService.update(
      id,
      updateOrganizationDto,
      req.user.id,
      req.user.role,
    );
  }

  @Delete(':id')
  remove(
    @Param(
      'id',
      ParseIntPipe,
    )
    id: number,

    @Request()
    req: AuthenticatedRequest,
  ) {
    return this.organizationsService.remove(
      id,
      req.user.id,
      req.user.role,
    );
  }

  @Get(':id/members')
  findMembers(
    @Param(
      'id',
      ParseIntPipe,
    )
    id: number,

    @Request()
    req: AuthenticatedRequest,
  ) {
    return this.organizationsService.findMembers(
      id,
      req.user.id,
      req.user.role,
    );
  }

  @Post(':id/members')
  addMember(
    @Param(
      'id',
      ParseIntPipe,
    )
    id: number,

    @Body()
    addMemberDto: AddMemberDto,

    @Request()
    req: AuthenticatedRequest,
  ) {
    return this.organizationsService.addMember(
      id,
      addMemberDto,
      req.user.id,
      req.user.role,
    );
  }

  @Patch(':id/members/:userId')
  updateMemberRole(
    @Param(
      'id',
      ParseIntPipe,
    )
    id: number,

    @Param(
      'userId',
      ParseIntPipe,
    )
    memberUserId: number,

    @Body()
    updateMemberRoleDto: UpdateMemberRoleDto,

    @Request()
    req: AuthenticatedRequest,
  ) {
    return this.organizationsService.updateMemberRole(
      id,
      memberUserId,
      updateMemberRoleDto,
      req.user.id,
      req.user.role,
    );
  }

  @Patch(':id/ownership/:userId')
  transferOwnership(
    @Param(
      'id',
      ParseIntPipe,
    )
    id: number,

    @Param(
      'userId',
      ParseIntPipe,
    )
    newOwnerUserId: number,

    @Request()
    req: AuthenticatedRequest,
  ) {
    return this.organizationsService.transferOwnership(
      id,
      newOwnerUserId,
      req.user.id,
      req.user.role,
    );
  }

  @Delete(':id/members/:userId')
  removeMember(
    @Param(
      'id',
      ParseIntPipe,
    )
    id: number,

    @Param(
      'userId',
      ParseIntPipe,
    )
    memberUserId: number,

    @Request()
    req: AuthenticatedRequest,
  ) {
    return this.organizationsService.removeMember(
      id,
      memberUserId,
      req.user.id,
      req.user.role,
    );
  }
}
