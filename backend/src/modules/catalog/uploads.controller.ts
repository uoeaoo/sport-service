import {
  BadRequestException,
  Controller,
  Post,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  ApiBearerAuth,
  ApiBody,
  ApiConsumes,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { AppConfigService } from '../../config/app-config.service';
import { Roles } from '../../common/decorators/roles.decorator';
import { ROLES } from '../../common/types/auth.types';

@ApiTags('uploads')
@ApiBearerAuth()
@Roles(ROLES.ADMIN, ROLES.STAFF)
@Controller('uploads')
export class UploadsController {
  constructor(private readonly config: AppConfigService) {}

  @Post()
  @UseInterceptors(FileInterceptor('file'))
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: { file: { type: 'string', format: 'binary' } },
    },
  })
  @ApiOperation({ summary: 'Загрузка изображения товара/обложки (до 5 МБ)' })
  upload(@UploadedFile() file?: Express.Multer.File) {
    if (!file) {
      throw new BadRequestException('Файл не передан. Ожидается поле «file»');
    }
    return {
      url: `${this.config.uploadsPublicPrefix}/${file.filename}`,
      filename: file.filename,
      size: file.size,
      mimetype: file.mimetype,
    };
  }
}
