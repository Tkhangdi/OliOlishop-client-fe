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
            './feature/profile-information/profile-information.component'
          ).then(m => m.ProfileInformationComponent),
        data: { title: 'OliOli - Hồ sơ' },
      },
      {
        path: 'orders',
        loadComponent: () =>
          import('./feature/order-management/order-management.component').then(
            m => m.OrderManagementComponent
          ),
        data: { title: 'OliOli - Đơn mua' },
      },
      {
        path: 'change-password',
        loadComponent: () =>
          import('./feature/change-password/change-password.component').then(
            m => m.ChangePasswordComponent
          ),
        data: { title: 'OliOli - Đổi mật khẩu' },
      },
      {
        path: 'address',
        loadComponent: () =>
          import('./feature/address/address.component').then(
            m => m.AddressComponent
          ),
        data: { title: 'OliOli - Địa chỉ' },
      },
      {
        path: 'policy',
        loadComponent: () =>
          import('./feature/polici/polici.component').then(
            m => m.PoliciComponent
          ),
        data: { title: 'OliOli - Chính sách' },
      },
    ],
  },
];

export default PROFILE_ROUTES;
