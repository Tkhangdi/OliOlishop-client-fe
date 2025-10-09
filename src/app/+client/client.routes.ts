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
        path: 'auth',
        loadChildren: () => import('../+client/+auth/auth.routes'),
        data: { title: 'Authentication' },
      },
    ],
  },
];
export default CLIENT_ROUTES;
