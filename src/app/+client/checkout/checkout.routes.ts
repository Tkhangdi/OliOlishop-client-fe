import { Route } from '@angular/router';
import { CheckoutComponent } from './feature/checkout.component';
import { CheckoutConfirmComponent } from './feature/checkout-confirm/checkout-confirm.component';

export const checkoutRoutes: Route[] = [
  {
    path: '',
    component: CheckoutComponent,
  },
  {
    path: 'confirm',
    component: CheckoutConfirmComponent,
  },
  {
    path: 'fail',
    component: CheckoutConfirmComponent,
  },
];
