import { Routes } from '@angular/router';
import { AuthGuard } from '@core/guards/auth.guard';
import { authDialogGuard } from '@core/guards/auth-dialog.guard';
import { MaintenanceGuard, publicGuard } from '@core/guards/maintenance.guard';

export const routes: Routes = [
  // Home module
  {
    path: '',
    loadChildren: () => import('@features/home/home.routes').then((m) => m.HOME_ROUTES),
    canActivate: [publicGuard]
  },

  // Login, registration and password reset are a popup (AuthDialogComponent), these addresses only open it
  { path: 'login', canActivate: [authDialogGuard('login')], children: [] },
  { path: 'register', canActivate: [authDialogGuard('register')], children: [] },
  { path: 'forgot-password', canActivate: [authDialogGuard('forgot-password')], children: [] },
  { path: 'reset-password', canActivate: [authDialogGuard('reset-password')], children: [] },

  // Maintenance
  {
    path: 'maintenance',
    loadComponent: () => import('@features/auth/components/auth-page/auth-page.component').then((m) => m.AuthPageComponent),
    children: [
      {
        path: '',
        loadComponent: () => import('@features/auth/components/maintenance/maintenance.component').then((m) => m.MaintenanceComponent),
        canActivate: [MaintenanceGuard]
      }
    ]
  },

  // Search module
  {
    path: 'search',
    loadChildren: () => import('@features/search/search.routes').then((m) => m.SEARCH_ROUTES),
    canActivate: [publicGuard]
  },

  // User module
  {
    path: 'u',
    loadChildren: () => import('@features/user/user.routes').then((m) => m.USER_ROUTES),
    canActivate: [AuthGuard]
  },

  // Watchlist module
  {
    path: 'watchlist',
    loadChildren: () => import('@features/watchlist/watchlist.routes').then((m) => m.WATCHLIST_ROUTES),
    canActivate: [AuthGuard]
  },

  // Recommend module
  {
    path: 'explore',
    loadChildren: () => import('@features/recommend/recommend.routes').then((m) => m.RECOMMEND_ROUTES),
    canActivate: [publicGuard]
  },

  // Title module
  {
    path: 'movie',
    loadChildren: () => import('@features/title/title.routes').then((m) => m.TITLE_ROUTES),
    data: { type: 'movie' },
    canActivate: [publicGuard]
  },
  {
    path: 'tv',
    loadChildren: () => import('@features/title/title.routes').then((m) => m.TITLE_ROUTES),
    data: { type: 'tv' },
    canActivate: [publicGuard]
  },

  // Sudo module - guards defined in the module
  { path: '', loadChildren: () => import('@features/sudo/sudo.routes').then((m) => m.SUDO_ROUTES) },

  // About module
  {
    path: '',
    loadChildren: () => import('@features/about/about.routes').then((m) => m.ABOUT_ROUTES)
  },

  // 404 error page
  {
    path: '**',
    loadComponent: () => import('@shared/components/error/error.component').then((m) => m.ErrorComponent),
    canActivate: [publicGuard]
  }
];
