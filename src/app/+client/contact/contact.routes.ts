import { Routes } from '@angular/router';
import { ContactComponent } from './feature/contact.component';

const routes: Routes = [
  {
    path: '',
    component: ContactComponent,
    data: { title: 'OliOli - Liên hệ' },
  },
];

export default routes;
