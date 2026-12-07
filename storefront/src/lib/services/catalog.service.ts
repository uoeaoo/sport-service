import { api } from '../api/client';
import type { CategoryNode, Paginated, Product } from '../api/types';

export interface SearchSuggestions {
  categories: Array<{ id: string; name: string; slug: string }>;
  products: Product[];
}

export interface ProductsQuery {
  page?: number;
  limit?: number;
  categoryId?: string;
  subcategoryId?: string;
  search?: string;
  sort?: 'new' | 'price_asc' | 'price_desc' | 'name';
}

export const catalogService = {
  categories: (): Promise<CategoryNode[]> => api.get<CategoryNode[]>('/catalog/categories'),

  products: (query: ProductsQuery = {}): Promise<Paginated<Product>> =>
    api.get<Paginated<Product>>('/catalog/products', {
      page: query.page,
      limit: query.limit ?? 12,
      categoryId: query.categoryId,
      subcategoryId: query.subcategoryId,
      search: query.search,
      sort: query.sort,
    }),

  search: (query: string): Promise<SearchSuggestions> =>
    api.get<SearchSuggestions>('/catalog/search', { q: query }),

  product: (slug: string): Promise<Product> =>
    api.get<Product>(`/catalog/products/${encodeURIComponent(slug)}`),
};
