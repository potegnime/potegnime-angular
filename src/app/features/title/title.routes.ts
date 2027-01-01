import { Routes } from '@angular/router';

export const TITLE_ROUTES: Routes = [
  {
    path: ':id',
    loadComponent: () => import('./components/title-page/title-page.component').then((m) => m.TitlePageComponent)
  }
];
