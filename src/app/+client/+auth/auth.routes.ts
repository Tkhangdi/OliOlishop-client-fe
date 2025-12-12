import { Routes } from '@angular/router';
import { AuthLayoutComponent } from './layout.component';

const AUTH_ROUTES: Routes = [
  {
    path: '',
    component: AuthLayoutComponent,
    children: [
      {
        path: '',
        redirectTo: 'login',
        pathMatch: 'full',
      },
      {
        path: 'login',
        loadComponent: () =>
          import('./feature/login/login.component').then(m => m.LoginComponent),
        data: { title: 'OliOli - Đăng nhập' },
      },
      {
        path: 'register',
        loadComponent: () =>
          import('./feature/register/register.component').then(
            m => m.RegisterComponent
          ),
        data: { title: 'OliOli - Đăng ký' },
      },
      {
        path: 'reset-password',
        loadComponent: () =>
          import('./feature/reset-password/reset-password.component').then(
            m => m.ResetPasswordComponent
          ),
        data: { title: 'OliOli - Đặt lại mật khẩu' },
      },
    ],
  },
];
export default AUTH_ROUTES;
