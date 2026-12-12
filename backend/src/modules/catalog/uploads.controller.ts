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
import sharp from 'sharp';
import { unlink, stat } from 'fs/promises';
import { resolve } from 'path';
import { randomUUID } from 'crypto';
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
  @ApiOperation({ summary: 'Загрузка изображения товара/обложки (до 25 МБ)' })
  upload(@UploadedFile() file?: Express.Multer.File) {
    if (!file) {
      throw new BadRequestException('Файл не передан. Ожидается поле «file»');
    }
    if (!file.mimetype.startsWith('image/')) {
      throw new BadRequestException('Здесь можно загрузить только изображение');
    }
    return {
      url: `${this.config.uploadsPublicPrefix}/${file.filename}`,
      filename: file.filename,
      size: file.size,
      mimetype: file.mimetype,
    };
  }

  @Post('document')
  @UseInterceptors(FileInterceptor('file'))
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: { file: { type: 'string', format: 'binary' } },
    },
  })
  @ApiOperation({ summary: 'Загрузка документа (pdf/doc/docx, до 10 МБ)' })
  uploadDocument(@UploadedFile() file?: Express.Multer.File) {
    if (!file) {
      throw new BadRequestException('Файл не передан. Ожидается поле «file»');
    }
    const allowed = [
      'application/pdf',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    ];
    if (!allowed.includes(file.mimetype)) {
      throw new BadRequestException('Допустимы только pdf, doc и docx');
    }
    return {
      url: `${this.config.uploadsPublicPrefix}/${file.filename}`,
      filename: file.filename,
      size: file.size,
      mimetype: file.mimetype,
    };
  }

  @Post('banner')
  @UseInterceptors(FileInterceptor('file'))
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: { file: { type: 'string', format: 'binary' } },
    },
  })
  @ApiOperation({
    summary:
      'Загрузка изображения баннера: минимум 1440×450, конвертация в WebP (до 25 МБ)',
  })
  async uploadBanner(@UploadedFile() file?: Express.Multer.File) {
    if (!file) {
      throw new BadRequestException('Файл не передан. Ожидается поле «file»');
    }

    const directory = resolve(process.cwd(), this.config.uploadsDir);
    const inputPath = resolve(directory, file.filename);

    try {
      const metadata = await sharp(inputPath).metadata();
      if (!metadata.width || !metadata.height) {
        throw new BadRequestException('Не удалось прочитать изображение');
      }
      if (metadata.width < 1440 || metadata.height < 450) {
        throw new BadRequestException(
          `Слишком маленькое изображение: ${metadata.width}×${metadata.height}. ` +
            'Для баннера нужно минимум 1440×450, рекомендуется 2560×780',
        );
      }

      const filename = `${Date.now()}-${randomUUID()}.webp`;
      const outputPath = resolve(directory, filename);
      await sharp(inputPath)
        .rotate()
        .resize({
          width: 2560,
          height: 1440,
          fit: 'inside',
          withoutEnlargement: true,
        })
        .webp({ quality: 90 })
        .toFile(outputPath);

      const output = await sharp(outputPath).metadata();
      const info = await stat(outputPath);
      await unlink(inputPath).catch(() => undefined);

      return {
        url: `${this.config.uploadsPublicPrefix}/${filename}`,
        filename,
        width: output.width,
        height: output.height,
        size: info.size,
      };
    } catch (error) {
      await unlink(inputPath).catch(() => undefined);
      if (error instanceof BadRequestException) throw error;
      throw new BadRequestException('Не удалось обработать изображение');
    }
  }
}
