import { ApplicationConfig, inject, provideAppInitializer } from '@angular/core';
import {
  ActivatedRouteSnapshot,
  PreloadAllModules,
  provideRouter,
  withInMemoryScrolling,
  withPreloading,
  withViewTransitions
} from '@angular/router';
import { HTTP_INTERCEPTORS, provideHttpClient, withInterceptorsFromDi } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';

import { routes } from './app.routes';
import { ApiInterceptor } from '@core/interceptor/api/api.interceptor';
import { ConfigService } from '@core/services/config/config.service';
import { AuthService } from '@features/auth/services/auth/auth.service';
import { ApplicationDataService } from '@core/services/application-data/application-data.service';

export const appConfig: ApplicationConfig = {
  providers: [
    provideRouter(
      routes,
      // Code of all pages loads in the background, so a click does not have to wait for it
      withPreloading(PreloadAllModules),
      withInMemoryScrolling({ scrollPositionRestoration: 'enabled', anchorScrolling: 'enabled' }),
      withViewTransitions({
        skipInitialTransition: true,
        // Only cross-fade between pages, not when filters change query params on the same page
        onViewTransitionCreated: ({ transition, from, to }) => {
          const leaf = (s: ActivatedRouteSnapshot): unknown =>
            s.firstChild ? leaf(s.firstChild) : s.routeConfig;
          if (leaf(from) === leaf(to)) transition.skipTransition();
        }
      })
    ),
    provideHttpClient(withInterceptorsFromDi()),
    provideAppInitializer(() => {
      const configService = inject(ConfigService);
      const authService = inject(AuthService);
      const applicationDataService = inject(ApplicationDataService);

      return configService.loadConfig().then(() => {
        return firstValueFrom(authService.refreshToken())
          .then(() => {
            // User is authenticated, fetch application data
            return firstValueFrom(applicationDataService.fetchApplicationData());
          })
          .catch(() => {
            // refresh failed (no valid refresh token or user not authenticated)
            // expected for unauthenticated users accessing public routes
            // silently continue - protected routes will redirect via AuthGuard
            return null;
          });
      });
    }),
    {
      provide: HTTP_INTERCEPTORS,
      useClass: ApiInterceptor,
      multi: true
    }
  ]
};
