import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Put,
  Query,
  Req,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';
import { PERMISSIONS } from '../../common/constants/permissions';
import { RequirePermissions } from '../../common/decorators/permissions.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import type { AuthenticatedUser } from '../../common/types/auth.types';
import { requestMeta } from '../../common/utils/request-meta.util';
import { CategoriesService } from './categories.service';
import {
  CreateCategoryDto,
  CreateSubcategoryDto,
  UpdateCategoryAttributesDto,
  UpdateCategoryDto,
  UpdateSubcategoryDto,
} from './dto/category.dto';
import { ProductsService } from './products.service';
import { CreateProductDto, UpdateProductDto } from './dto/product.dto';
import { QueryProductsDto } from './dto/query-products.dto';

@ApiTags('categories')
@ApiBearerAuth()
@Controller('categories')
export class CategoriesController {
  constructor(private readonly categoriesService: CategoriesService) {}

  @Get()
  @RequirePermissions(PERMISSIONS.CATEGORIES_READ)
  @ApiOperation({ summary: 'Дерево категорий и подкатегорий (админка)' })
  tree() {
    return this.categoriesService.tree();
  }

  @Post()
  @RequirePermissions(PERMISSIONS.CATEGORIES_WRITE)
  createCategory(
    @Body() dto: CreateCategoryDto,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() request: Request,
  ) {
    return this.categoriesService.createCategory(
      dto,
      actor,
      requestMeta(request),
    );
  }

  @Patch(':id')
  @RequirePermissions(PERMISSIONS.CATEGORIES_WRITE)
  updateCategory(
    @Param('id') id: string,
    @Body() dto: UpdateCategoryDto,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() request: Request,
  ) {
    return this.categoriesService.updateCategory(
      id,
      dto,
      actor,
      requestMeta(request),
    );
  }

  @Put(':id/attributes')
  @RequirePermissions(PERMISSIONS.CATEGORIES_ATTRIBUTES)
  @ApiOperation({ summary: 'Параметры и характеристики категории' })
  setAttributes(
    @Param('id') id: string,
    @Body() dto: UpdateCategoryAttributesDto,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() request: Request,
  ) {
    return this.categoriesService.setAttributes(
      id,
      dto,
      actor,
      requestMeta(request),
    );
  }

  @Delete(':id')
  @RequirePermissions(PERMISSIONS.CATEGORIES_WRITE)
  deleteCategory(
    @Param('id') id: string,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() request: Request,
  ) {
    return this.categoriesService.deleteCategory(
      id,
      actor,
      requestMeta(request),
    );
  }

  @Post(':categoryId/subcategories')
  @RequirePermissions(PERMISSIONS.CATEGORIES_WRITE)
  createSubcategory(
    @Param('categoryId') categoryId: string,
    @Body() dto: CreateSubcategoryDto,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() request: Request,
  ) {
    return this.categoriesService.createSubcategory(
      categoryId,
      dto,
      actor,
      requestMeta(request),
    );
  }

  @Patch('subcategories/:id')
  @RequirePermissions(PERMISSIONS.CATEGORIES_WRITE)
  updateSubcategory(
    @Param('id') id: string,
    @Body() dto: UpdateSubcategoryDto,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() request: Request,
  ) {
    return this.categoriesService.updateSubcategory(
      id,
      dto,
      actor,
      requestMeta(request),
    );
  }

  @Delete('subcategories/:id')
  @RequirePermissions(PERMISSIONS.CATEGORIES_WRITE)
  deleteSubcategory(
    @Param('id') id: string,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() request: Request,
  ) {
    return this.categoriesService.deleteSubcategory(
      id,
      actor,
      requestMeta(request),
    );
  }
}

@ApiTags('products')
@ApiBearerAuth()
@Controller('products')
export class ProductsController {
  constructor(private readonly productsService: ProductsService) {}

  @Get()
  @RequirePermissions(PERMISSIONS.PRODUCTS_READ)
  @ApiOperation({ summary: 'Список товаров для админки (все статусы)' })
  list(@Query() query: QueryProductsDto) {
    return this.productsService.list(query, false);
  }

  @Get(':id')
  @RequirePermissions(PERMISSIONS.PRODUCTS_READ)
  getOne(@Param('id') id: string) {
    return this.productsService.findOne(id, false);
  }

  @Post()
  @RequirePermissions(PERMISSIONS.PRODUCTS_WRITE)
  create(
    @Body() dto: CreateProductDto,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() request: Request,
  ) {
    return this.productsService.create(dto, actor, requestMeta(request));
  }

  @Patch(':id')
  @RequirePermissions(PERMISSIONS.PRODUCTS_WRITE)
  update(
    @Param('id') id: string,
    @Body() dto: UpdateProductDto,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() request: Request,
  ) {
    return this.productsService.update(id, dto, actor, requestMeta(request));
  }

  @Delete(':id')
  @RequirePermissions(PERMISSIONS.PRODUCTS_DELETE)
  remove(
    @Param('id') id: string,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() request: Request,
  ) {
    return this.productsService.remove(id, actor, requestMeta(request));
  }
}
