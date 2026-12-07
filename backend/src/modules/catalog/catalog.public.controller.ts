import { Controller, Get, Param, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Public } from '../../common/decorators/public.decorator';
import { CategoriesService } from './categories.service';
import { ProductsService } from './products.service';
import { QueryProductsDto } from './dto/query-products.dto';

/** Публичный каталог для витрины магазина. Только активные товары. */
@ApiTags('catalog')
@Public()
@Controller('catalog')
export class CatalogController {
  constructor(
    private readonly categoriesService: CategoriesService,
    private readonly productsService: ProductsService,
  ) {}

  @Get('categories')
  @ApiOperation({ summary: 'Дерево категорий с товарами (публично)' })
  categories() {
    return this.categoriesService.tree();
  }

  @Get('products')
  @ApiOperation({ summary: 'Активные товары с фильтрами и пагинацией' })
  products(@Query() query: QueryProductsDto) {
    return this.productsService.list(query, true);
  }

  @Get('search')
  @ApiOperation({ summary: 'Подсказки поиска: категории и товары (публично)' })
  async search(@Query('q') q?: string) {
    const term = (q ?? '').trim();
    if (term.length < 2) return { categories: [], products: [] };

    const [categories, products] = await Promise.all([
      this.categoriesService.search(term, 5),
      this.productsService.list({ page: 1, limit: 5, search: term }, true),
    ]);
    return { categories, products: products.items };
  }

  @Get('products/:idOrSlug')
  @ApiOperation({ summary: 'Карточка активного товара по id или slug' })
  product(@Param('idOrSlug') idOrSlug: string) {
    return this.productsService.findOne(idOrSlug, true);
  }
}
