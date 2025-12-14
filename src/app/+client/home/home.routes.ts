import { Routes } from '@angular/router';

const HOME_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./feature/home.component').then(m => m.HomeComponent),
    data: { title: 'OliOli - Trang chủ' },
  },
];
export default HOME_ROUTES;
