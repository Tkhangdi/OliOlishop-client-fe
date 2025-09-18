import { Routes } from '@angular/router';

const PAGE404_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./page-404.component').then(m => m.Page404Component),
  },
];
export default PAGE404_ROUTES;
