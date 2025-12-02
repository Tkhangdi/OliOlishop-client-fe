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
        data: { title: 'Hồ Sơ' },
      },
      {
        path: 'orders',
        loadComponent: () =>
          import('./feature/order-management/order-management.component').then(
            m => m.OrderManagementComponent
          ),
        data: { title: 'Đơn Mua' },
      },
      {
        path: 'change-password',
        loadComponent: () =>
          import('./feature/change-password/change-password.component').then(
            m => m.ChangePasswordComponent
          ),
        data: { title: 'Đổi Mật Khẩu' },
      },
      {
        path: 'address',
        loadComponent: () =>
          import('./feature/address/address.component').then(
            m => m.AddressComponent
          ),
        data: { title: 'Địa Chỉ' },
      },
      {
        path: 'policy',
        loadComponent: () =>
          import('./feature/polici/polici.component').then(
            m => m.PoliciComponent
          ),
        data: { title: 'Chính Sách' },
      },
    ],
  },
];

export default PROFILE_ROUTES;
