export interface Product {
  id: string;
  name: string;
  image: string;
  brandId: string;
  categoryId: string;
  minPrice: number;
  maxPrice: number;
  score?: number; // Image search relevance score
}

export interface ProductListResult {
  content: Product[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}
