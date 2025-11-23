export interface TopProduct {
  name: string;
  image: string;
  deleteStatus: string;
  categoryId: string;
  productSpuId: string;
  brandId: string;
  maxPrice: number;
  minPrice: number;
  totalQuantitySold: number | null;
}
