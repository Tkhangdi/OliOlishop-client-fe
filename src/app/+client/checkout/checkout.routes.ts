import { Route } from '@angular/router';
import { CheckoutComponent } from './feature/checkout.component';
import { CheckoutConfirmComponent } from './feature/checkout-confirm/checkout-confirm.component';

export const checkoutRoutes: Route[] = [
  {
    path: '',
    component: CheckoutComponent,
    data: { title: 'OliOli - Thanh toán' },
  },
  {
    path: 'confirm',
    component: CheckoutConfirmComponent,
    data: { title: 'OliOli - Xác nhận đơn hàng' },
  },
  {
    path: 'fail',
    component: CheckoutConfirmComponent,
    data: { title: 'OliOli - Đơn hàng thất bại' },
  },
];
