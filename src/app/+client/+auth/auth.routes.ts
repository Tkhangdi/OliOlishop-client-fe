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
      },
      {
        path: 'register',
        loadComponent: () =>
          import('./feature/register/register.component').then(
            m => m.RegisterComponent
          ),
      },
      {
        path: 'reset-password',
        loadComponent: () =>
          import('./feature/reset-password/reset-password.component').then(
            m => m.ResetPasswordComponent
          ),
        data: { title: 'Đặt Lại Mật Khẩu' },
      },
    ],
  },
];
export default AUTH_ROUTES;
