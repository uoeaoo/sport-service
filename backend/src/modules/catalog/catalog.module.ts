import { BadRequestException, Module } from '@nestjs/common';
import { MulterModule } from '@nestjs/platform-express';
import { MongooseModule } from '@nestjs/mongoose';
import { diskStorage } from 'multer';
import { mkdirSync } from 'fs';
import { resolve } from 'path';
import { randomUUID } from 'crypto';
import { AppConfigService } from '../../config/app-config.service';
import { CatalogController } from './catalog.public.controller';
import {
  CategoriesController,
  ProductsController,
} from './catalog.admin.controller';
import { UploadsController } from './uploads.controller';
import { CategoriesService } from './categories.service';
import { ProductsService } from './products.service';
import { Category, CategorySchema } from './schemas/category.schema';
import { Subcategory, SubcategorySchema } from './schemas/subcategory.schema';
import { Product, ProductSchema } from './schemas/product.schema';

const ALLOWED_FILE_TYPES =
  /^(image\/(png|jpe?g|webp|gif|avif)|application\/pdf|application\/msword|application\/vnd\.openxmlformats-officedocument\.wordprocessingml\.document)$/;
const MAX_FILE_SIZE = 10 * 1024 * 1024;

// Расширение берём из mimetype, а не из имени файла: иначе можно прислать
// «картинку» с именем x.html и получить HTML на домене магазина.
const IMAGE_EXTENSIONS: Record<string, string> = {
  'image/png': '.png',
  'image/jpeg': '.jpg',
  'image/webp': '.webp',
  'image/gif': '.gif',
  'image/avif': '.avif',
  'application/pdf': '.pdf',
  'application/msword': '.doc',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document':
    '.docx',
};

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Category.name, schema: CategorySchema },
      { name: Subcategory.name, schema: SubcategorySchema },
      { name: Product.name, schema: ProductSchema },
    ]),
    MulterModule.registerAsync({
      inject: [AppConfigService],
      useFactory: (config: AppConfigService) => ({
        storage: diskStorage({
          destination: (_request, _file, callback) => {
            const directory = resolve(process.cwd(), config.uploadsDir);
            mkdirSync(directory, { recursive: true });
            callback(null, directory);
          },
          filename: (_request, file, callback) => {
            const extension = IMAGE_EXTENSIONS[file.mimetype] ?? '.bin';
            callback(null, `${Date.now()}-${randomUUID()}${extension}`);
          },
        }),
        limits: { fileSize: MAX_FILE_SIZE },
        fileFilter: (_request, file, callback) => {
          if (!ALLOWED_FILE_TYPES.test(file.mimetype)) {
            callback(
              new BadRequestException(
                'Допустимы изображения (png, jpg, webp, gif, avif) и документы (pdf, doc, docx)',
              ),
              false,
            );
            return;
          }
          callback(null, true);
        },
      }),
    }),
  ],
  controllers: [
    CatalogController,
    CategoriesController,
    ProductsController,
    UploadsController,
  ],
  providers: [CategoriesService, ProductsService],
  exports: [CategoriesService, ProductsService, MongooseModule],
})
export class CatalogModule {}
