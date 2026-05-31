import { Routes } from '@angular/router';

export const SURGERIES_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./surgery-list-page/surgery-list-page.component').then(m => m.SurgeryListPageComponent),
  },
];
