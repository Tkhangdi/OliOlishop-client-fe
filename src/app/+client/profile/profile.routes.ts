import { Routes } from '@angular/router';
import { ProfileLayoutComponent } from './profile-layout.component';

export const PROFILE_ROUTES: Routes = [
  {
    path: '',
    component: ProfileLayoutComponent,
    children: [
      {
        path: '',
        redirectTo: 'information',
        pathMatch: 'full',
      },
      {
        path: 'information',
        loadComponent: () =>
          import(
            './components/profile-information/profile-information.component'
          ).then(m => m.ProfileInformationComponent),
        data: { title: 'Hồ Sơ' },
      },
      {
        path: 'orders',
        loadComponent: () =>
          import(
            './components/order-management/order-management.component'
          ).then(m => m.OrderManagementComponent),
        data: { title: 'Đơn Mua' },
      },
      {
        path: 'change-password',
        loadComponent: () =>
          import('./components/change-password/change-password.component').then(
            m => m.ChangePasswordComponent
          ),
        data: { title: 'Đổi Mật Khẩu' },
      },
      {
        path: 'address',
        loadComponent: () =>
          import('./components/address/address.component').then(
            m => m.AddressComponent
          ),
        data: { title: 'Địa Chỉ' },
      },
    ],
  },
];

export default PROFILE_ROUTES;
