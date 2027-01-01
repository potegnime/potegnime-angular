import { Routes } from '@angular/router';

export const WATCHLIST_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () => import('./components/watchlist-page/watchlist-page.component').then((m) => m.WatchlistPageComponent)
  }
];
