import { Routes } from '@angular/router';
import { MainLayoutComponent } from './layout/main-layout/main-layout.component';

export const routes: Routes = [
  {
    path: '',
    component: MainLayoutComponent,
    children: [
      { path: '', redirectTo: 'schedule', pathMatch: 'full' },
      { path: 'schedule',  loadChildren: () => import('./features/schedule/schedule.routes').then(m => m.SCHEDULE_ROUTES) },
      { path: 'surgeries', loadChildren: () => import('./features/surgeries/surgeries.routes').then(m => m.SURGERIES_ROUTES) },
      { path: 'patients',  loadChildren: () => import('./features/patients/patients.routes').then(m => m.PATIENTS_ROUTES) },
      { path: 'doctors',   loadChildren: () => import('./features/doctors/doctors.routes').then(m => m.DOCTORS_ROUTES) },
      { path: 'rooms',     loadChildren: () => import('./features/rooms/rooms.routes').then(m => m.ROOMS_ROUTES) },
      { path: 'optimizer', loadChildren: () => import('./features/optimizer/optimizer.routes').then(m => m.OPTIMIZER_ROUTES) },
    ],
  },
  { path: '**', redirectTo: '' },
];
