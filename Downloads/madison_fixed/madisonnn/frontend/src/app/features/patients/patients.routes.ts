import { Routes } from '@angular/router';

export const PATIENTS_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./patient-list-page/patient-list-page.component').then(m => m.PatientListPageComponent),
  },
];
