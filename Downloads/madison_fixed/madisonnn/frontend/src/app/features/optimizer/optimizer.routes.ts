import { Routes } from '@angular/router';
export const OPTIMIZER_ROUTES: Routes = [{
  path: '',
  loadComponent: () => import('./optimizer-page/optimizer-page.component').then(m => m.OptimizerPageComponent),
}];
