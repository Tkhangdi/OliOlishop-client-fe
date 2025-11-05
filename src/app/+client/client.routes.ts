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
        path: 'product',
        loadChildren: () =>
          import('../+client/product/product.routes').then(
            m => m.PRODUCT_ROUTES
          ),
        data: { title: 'Product' },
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
      {
        path: 'contact',
        loadChildren: () =>
          import('../+client/contact/contact.routes').then(m => m.default),
        data: { title: 'Contact' },
      },
      {
        path: 'not-found',
        loadChildren: () =>
          import('../shared/ui/page/page-not-found/page-not-found.routes').then(
            m => m.default
          ),
        data: { title: 'Không Tìm Thấy' },
      },
    ],
  },
];
export default CLIENT_ROUTES;
