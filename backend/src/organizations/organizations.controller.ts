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
  UploadedFile,
  UseGuards,
  UseInterceptors,
  BadRequestException,
} from '@nestjs/common';

import { FileInterceptor } from '@nestjs/platform-express';
import { memoryStorage } from 'multer';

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

const logoUploadOptions = {
  storage: memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024,
    files: 1,
  },
  fileFilter: (
    _req: Express.Request,
    file: Express.Multer.File,
    callback: (error: Error | null, acceptFile: boolean) => void,
  ) => {
    const allowedTypes = [
      'image/jpeg',
      'image/png',
      'image/webp',
    ];

    if (!allowedTypes.includes(file.mimetype)) {
      callback(
        new BadRequestException(
          'Only JPG, PNG, and WEBP images are supported',
        ),
        false,
      );
      return;
    }

    callback(null, true);
  },
};

@Controller('organizations')
@UseGuards(JwtAuthGuard)
export class OrganizationsController {
  constructor(
    private readonly organizationsService: OrganizationsService,
  ) {}

  @Post()
  @UseInterceptors(
    FileInterceptor('logoFile', logoUploadOptions),
  )
  create(
    @Body() dto: CreateOrganizationDto,
    @UploadedFile() file: Express.Multer.File | undefined,
    @Request() req: AuthenticatedRequest,
  ) {
    return this.organizationsService.create(
      dto,
      req.user.id,
      req.user.role,
      file,
    );
  }

  @Get('my')
  findMyOrganizations(
    @Request() req: AuthenticatedRequest,
  ) {
    return this.organizationsService.findMyOrganizations(
      req.user.id,
    );
  }

  @Get(':id')
  findOne(
    @Param('id', ParseIntPipe) id: number,
    @Request() req: AuthenticatedRequest,
  ) {
    return this.organizationsService.findOne(
      id,
      req.user.id,
      req.user.role,
    );
  }

  @Patch(':id')
  @UseInterceptors(
    FileInterceptor('logoFile', logoUploadOptions),
  )
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateOrganizationDto,
    @UploadedFile() file: Express.Multer.File | undefined,
    @Request() req: AuthenticatedRequest,
  ) {
    return this.organizationsService.update(
      id,
      dto,
      req.user.id,
      req.user.role,
      file,
    );
  }

  @Delete(':id')
  remove(
    @Param('id', ParseIntPipe) id: number,
    @Request() req: AuthenticatedRequest,
  ) {
    return this.organizationsService.remove(
      id,
      req.user.id,
      req.user.role,
    );
  }

  @Get(':id/members')
  findMembers(
    @Param('id', ParseIntPipe) id: number,
    @Request() req: AuthenticatedRequest,
  ) {
    return this.organizationsService.findMembers(
      id,
      req.user.id,
      req.user.role,
    );
  }

  @Post(':id/members')
  addMember(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: AddMemberDto,
    @Request() req: AuthenticatedRequest,
  ) {
    return this.organizationsService.addMember(
      id,
      dto,
      req.user.id,
      req.user.role,
    );
  }

  @Patch(':id/members/:userId')
  updateMemberRole(
    @Param('id', ParseIntPipe) id: number,
    @Param('userId', ParseIntPipe) memberUserId: number,
    @Body() dto: UpdateMemberRoleDto,
    @Request() req: AuthenticatedRequest,
  ) {
    return this.organizationsService.updateMemberRole(
      id,
      memberUserId,
      dto,
      req.user.id,
      req.user.role,
    );
  }

  @Patch(':id/ownership/:userId')
  transferOwnership(
    @Param('id', ParseIntPipe) id: number,
    @Param('userId', ParseIntPipe) newOwnerUserId: number,
    @Request() req: AuthenticatedRequest,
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
    @Param('id', ParseIntPipe) id: number,
    @Param('userId', ParseIntPipe) memberUserId: number,
    @Request() req: AuthenticatedRequest,
  ) {
    return this.organizationsService.removeMember(
      id,
      memberUserId,
      req.user.id,
      req.user.role,
    );
  }
}



