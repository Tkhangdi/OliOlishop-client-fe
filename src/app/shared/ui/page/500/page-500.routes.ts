import { Routes } from '@angular/router';

const PAGE500_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./page-500.component').then(m => m.Page500Component),
  },
];
export default PAGE500_ROUTES;
