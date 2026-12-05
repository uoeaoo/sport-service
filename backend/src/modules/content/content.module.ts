import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { CatalogModule } from '../catalog/catalog.module';
import { ArticlesService } from './articles.service';
import { PromotionsService } from './promotions.service';
import {
  ArticlesController,
  ContentPublicController,
  PromotionsController,
} from './content.controller';
import { Article, ArticleSchema } from './schemas/article.schema';
import { Promotion, PromotionSchema } from './schemas/promotion.schema';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Article.name, schema: ArticleSchema },
      { name: Promotion.name, schema: PromotionSchema },
    ]),
    CatalogModule,
  ],
  controllers: [
    ArticlesController,
    PromotionsController,
    ContentPublicController,
  ],
  providers: [ArticlesService, PromotionsService],
  exports: [ArticlesService, PromotionsService],
})
export class ContentModule {}
