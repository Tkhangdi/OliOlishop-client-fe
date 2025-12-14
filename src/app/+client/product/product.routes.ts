import { Routes } from '@angular/router';

export const PRODUCT_ROUTES: Routes = [
  {
    path: ':id',
    loadComponent: () =>
      import('./feature/product-details/show_details_product.component').then(
        m => m.ShowDetailsProductComponent
      ),
    data: { title: 'OliOli - Sản phẩm' },
  },
];
