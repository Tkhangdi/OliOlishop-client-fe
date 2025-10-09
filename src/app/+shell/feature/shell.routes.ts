import { Routes } from '@angular/router';

export const shellRoutes: Routes = [
  {
    path: '',
    redirectTo: '/home',
    pathMatch: 'full',
  },
  {
    path: 'oliolishop/auth',
    loadChildren: () => import('../../+client/+auth/auth.routes'),
  },
  {
    path: '',
    loadChildren: () => import('../../+client/client.routes'),
  },
  {
    path: '404',
    loadChildren: () => import('../../shared/ui/page/404/page-404.routes'),
  },
  {
    path: '500',
    loadChildren: () => import('../../shared/ui/page/500/page-500.routes'),
  },
  {
    path: '**',
    redirectTo: '/404',
  },
];
