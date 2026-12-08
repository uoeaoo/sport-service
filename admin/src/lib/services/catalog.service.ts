import { api } from '../api/client';
import type { CategoryNode, Paginated, Product, ProductStatus } from '../api/types';

export interface CategoryPayload {
  name: string;
  description?: string;
  sortOrder?: number;
  previewImage?: string;
}

export interface CategoryAttributePayload {
  key?: string;
  label: string;
  values: string[];
  isMain?: boolean;
  isFilterable?: boolean;
  affectsPrice?: boolean;
  sortOrder?: number;
}

export interface SubcategoryPayload {
  name: string;
  sortOrder?: number;
}

export interface ProductPayload {
  name: string;
  price: number;
  categoryId: string;
  subcategoryId: string;
  stock: number;
  status: ProductStatus;
  discountPercent?: number;
  loyaltyDiscountPercent?: number;
  shortDescription?: string;
  description?: string;
  images?: string[];
  sku?: string;
  isNew?: boolean;
  isHit?: boolean;
  isSale?: boolean;
  attributes?: { key: string; value: string }[];
  variantAttributes?: { key: string; values: string[] }[];
  variantPrices?: { key: string; value: string; price: number }[];
  characteristics?: { key: string; value: string }[];
  includesWarrantyCard?: boolean;
  includesManual?: boolean;
  manualUrl?: string;
}

export interface ProductsQuery {
  page?: number;
  limit?: number;
  search?: string;
  status?: ProductStatus | '';
  categoryId?: string;
  subcategoryId?: string;
}

export const catalogService = {
  categories: (): Promise<CategoryNode[]> => api.get<CategoryNode[]>('/categories'),

  createCategory: (payload: CategoryPayload): Promise<CategoryNode> =>
    api.post<CategoryNode>('/categories', payload),

  updateCategory: (id: string, payload: Partial<CategoryPayload>): Promise<CategoryNode> =>
    api.patch<CategoryNode>(`/categories/${id}`, payload),

  setCategoryAttributes: (
    id: string,
    attributes: CategoryAttributePayload[],
  ): Promise<unknown> => api.put(`/categories/${id}/attributes`, { attributes }),

  deleteCategory: (id: string): Promise<void> => api.delete<void>(`/categories/${id}`),

  createSubcategory: (
    categoryId: string,
    payload: SubcategoryPayload,
  ): Promise<{ id: string }> =>
    api.post<{ id: string }>(`/categories/${categoryId}/subcategories`, payload),

  updateSubcategory: (id: string, payload: Partial<SubcategoryPayload>): Promise<{ id: string }> =>
    api.patch<{ id: string }>(`/categories/subcategories/${id}`, payload),

  deleteSubcategory: (id: string): Promise<void> =>
    api.delete<void>(`/categories/subcategories/${id}`),

  products: (query: ProductsQuery): Promise<Paginated<Product>> =>
    api.get<Paginated<Product>>('/products', {
      query: {
        page: query.page,
        limit: query.limit,
        search: query.search || undefined,
        status: query.status || undefined,
        categoryId: query.categoryId || undefined,
        subcategoryId: query.subcategoryId || undefined,
      },
    }),

  createProduct: (payload: ProductPayload): Promise<Product> =>
    api.post<Product>('/products', payload),

  updateProduct: (id: string, payload: Partial<ProductPayload>): Promise<Product> =>
    api.patch<Product>(`/products/${id}`, payload),

  deleteProduct: (id: string): Promise<void> => api.delete<void>(`/products/${id}`),

  uploadDocument: async (file: File): Promise<string> => {
    const formData = new FormData();
    formData.append('file', file);
    const response = await api.post<{ url: string }>('/uploads/document', undefined, { formData });
    return response.url;
  },

  uploadImage: async (file: File): Promise<string> => {
    const formData = new FormData();
    formData.append('file', file);
    const response = await api.post<{ url: string }>('/uploads', undefined, { formData });
    return response.url;
  },
};
