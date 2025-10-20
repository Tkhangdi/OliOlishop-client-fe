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
          import('./components/login/feature/login.component').then(
            m => m.LoginComponent
          ),
      },
      {
        path: 'register',
        loadComponent: () =>
          import('./components/register/feature/register.component').then(
            m => m.RegisterComponent
          ),
      },
      {
        path: 'reset-password',
        loadComponent: () =>
          import(
            './components/reset-password/feature/reset-password.component'
          ).then(m => m.ResetPasswordComponent),
        data: { title: 'Đặt Lại Mật Khẩu' },
      },
    ],
  },
];
export default AUTH_ROUTES;
