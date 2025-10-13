import { Routes } from '@angular/router';

export const SHOW_DETAILS_PRODUCT_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./feature/show_details_product.component').then(
        m => m.ShowDetailsProductComponent
      ),
  },
];
