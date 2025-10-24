import { Routes } from '@angular/router';
import { LayoutComponent } from '../+shell/ui/layout.component';

const CLIENT_ROUTES: Routes = [
  {
    path: '',
    component: LayoutComponent,
    children: [
      {
        path: '',
        pathMatch: 'full',
        redirectTo: 'home',
      },
      {
        path: 'home',
        loadChildren: () => import('../+client/home/home.routes'),
        data: { title: 'Home' },
      },
      {
        path: 'category',
        loadChildren: () =>
          import('../+client/category/category.routes').then(m => m.default),
        data: { title: 'Category' },
      },
      {
        path: 'product/:id',
        loadChildren: () =>
          import(
            '../+client/product/components/show_details_product/show_details_product.routes'
          ).then(m => m.SHOW_DETAILS_PRODUCT_ROUTES),
        data: { title: 'Product Detail' },
      },
      {
        path: 'auth',
        loadChildren: () => import('../+client/+auth/auth.routes'),
        data: { title: 'Authentication' },
      },
      {
        path: 'profile',
        loadChildren: () =>
          import('../+client/profile/profile.routes').then(m => m.default),
        data: { title: 'Profile' },
      },
      {
        path: 'cart',
        loadChildren: () =>
          import('../+client/cart/cart.routes').then(m => m.cartRoutes),
        data: { title: 'Giỏ hàng' },
      },
      {
        path: 'checkout',
        loadChildren: () =>
          import('../+client/checkout/checkout.routes').then(
            m => m.checkoutRoutes
          ),
        data: { title: 'Thanh toán' },
      },
    ],
  },
];
export default CLIENT_ROUTES;
