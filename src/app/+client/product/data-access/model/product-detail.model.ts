export interface Brand {
  id: string;
  name: string;
}

export interface RelatedProduct {
  id: string;
  name: string;
  image: string;
  brandId: string;
  categoryId: string;
  minPrice: number;
  maxPrice: number;
}

export interface BreadCrumb {
  url: string;
  name: string;
  categoryId: string;
}

export interface Sku {
  id: string;
  skuCode: string; // Format: "{attr1_id}/{attr2_id}/..."
  image: string;
  productSpuId: string;
  price?: number;
  originalPrice: number;
  discountRate?: number;
  sort: number;
  status?: string; // 'Active' | 'Inactive'
  stock?: number; // Số lượng tồn kho
  skuStock?: number; // Số lượng tồn kho (từ API mới)
}

export interface SkuAttr {
  id: string;
  name: string; // "Màu sắc" hoặc "Size"
  value: string; // "Trắng", "Size 2", etc
  image: string;
  showPreviewImage: string;
}

export interface DesAttr {
  id: string;
  name: string;
  value: string;
}

export interface ProductDetail {
  id: string;
  name: string;
  sold: number;
  brand: Brand;
  productsSameCategory: RelatedProduct[];
  productSameBrand: RelatedProduct[];
  breadCrumb: BreadCrumb[];
  shortDescription: string;
  description: string;
  originalPrice: number;
  discountRate: number;
  skus: Sku[];
  skuAttrs: SkuAttr[];
  desAttrs: DesAttr[];
  media: string[];
  price: number;
}
