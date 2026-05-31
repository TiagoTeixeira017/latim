import { Routes } from '@angular/router';

export const DOCTORS_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./doctor-list-page/doctor-list-page.component').then(m => m.DoctorListPageComponent),
  },
];
