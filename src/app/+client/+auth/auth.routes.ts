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
    ],
  },
];
export default AUTH_ROUTES;
