import { Routes } from '@angular/router';

const categoryRoutes: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./feature/category.component').then(m => m.CategoryComponent),
    data: { title: 'OliOli - Danh mục' },
  },
];

export default categoryRoutes;
