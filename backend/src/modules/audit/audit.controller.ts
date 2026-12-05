import { Controller, Get, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { IsIn, IsMongoId, IsOptional, IsString } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { PaginationQueryDto } from '../../common/dto/pagination.dto';
import { PERMISSIONS } from '../../common/constants/permissions';
import { RequirePermissions } from '../../common/decorators/permissions.decorator';
import { AuditService } from './audit.service';
import { ROLES, type Role } from '../../common/types/auth.types';
import {
  AUDIT_CATEGORIES,
  type AuditCategory,
} from './schemas/audit-log.schema';

class AuditQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ description: 'ID пользователя' })
  @IsOptional()
  @IsMongoId()
  userId?: string;

  @ApiPropertyOptional({ description: 'Действие, например product.create' })
  @IsOptional()
  @IsString()
  action?: string;

  @ApiPropertyOptional({ enum: Object.values(AUDIT_CATEGORIES) })
  @IsOptional()
  @IsIn(Object.values(AUDIT_CATEGORIES))
  category?: AuditCategory;

  @ApiPropertyOptional({ enum: Object.values(ROLES) })
  @IsOptional()
  @IsIn(Object.values(ROLES))
  userRole?: Role;
}

@ApiTags('audit')
@ApiBearerAuth()
@Controller('audit-logs')
export class AuditController {
  constructor(private readonly auditService: AuditService) {}

  @Get()
  @RequirePermissions(PERMISSIONS.AUDIT_READ)
  async list(@Query() query: AuditQueryDto) {
    const result = await this.auditService.list(query);
    return {
      ...result,
      items: result.items.map((log) => ({
        id: log._id.toString(),
        userId: log.userId ? log.userId.toString() : null,
        userRole: log.userRole,
        category: log.category,
        action: log.action,
        entity: log.entity,
        entityId: log.entityId,
        meta: log.meta,
        ip: log.ip,
        userAgent: log.userAgent,
        createdAt: log.createdAt,
        expiresAt: log.expiresAt,
      })),
    };
  }
}
