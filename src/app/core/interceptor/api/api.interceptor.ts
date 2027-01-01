import { Injectable, inject } from '@angular/core';
import {
  HttpRequest,
  HttpHandler,
  HttpEvent,
  HttpInterceptor,
  HttpErrorResponse
} from '@angular/common/http';
import {
  Observable,
  catchError,
  finalize,
  map,
  of,
  shareReplay,
  switchMap,
  throwError
} from 'rxjs';

import { TokenService } from '@core/services/token/token.service';
import { AuthService } from '@features/auth/services/auth/auth.service';

@Injectable()
export class ApiInterceptor implements HttpInterceptor {
  private readonly tokenService = inject(TokenService);
  private readonly authService = inject(AuthService);

  /** Refresh in progress, shared by all requests that wait for a new token */
  private refreshing: Observable<string | undefined> | undefined;

  intercept(request: HttpRequest<any>, next: HttpHandler): Observable<HttpEvent<any>> {
    const token = this.tokenService.getToken();

    return next.handle(this.authorize(request, token)).pipe(
      catchError((err: HttpErrorResponse) => {
        // For login, register and refresh 401 is the answer. Logout needs a valid token like everything else.
        const isLogout = request.url.includes('/auth/logout');
        if (err.status !== 401 || (request.url.includes('/auth/') && !isLogout)) {
          return throwError(() => err);
        }
        if (!token) return this.loginRequired(err);

        return this.refresh().pipe(
          // Without a new token the request is repeated as a guest, most of the site works that way
          switchMap((newToken) =>
            next
              .handle(this.authorize(request, newToken))
              .pipe(
                catchError((retryErr: HttpErrorResponse) =>
                  retryErr.status === 401 && !newToken && !isLogout
                    ? this.loginRequired(retryErr)
                    : throwError(() => retryErr)
                )
              )
          )
        );
      })
    );
  }

  private authorize(request: HttpRequest<any>, token: string | undefined): HttpRequest<any> {
    return request.clone({
      withCredentials: true,
      headers: token ? request.headers.set('Authorization', `Bearer ${token}`) : request.headers
    });
  }

  private loginRequired(err: HttpErrorResponse): Observable<never> {
    this.authService.requireLogin();
    return throwError(() => err);
  }

  /** New token, or undefined when the session is over */
  private refresh(): Observable<string | undefined> {
    this.refreshing ??= this.authService.refreshToken().pipe(
      map((res) => res.accessToken),
      catchError(() => {
        this.authService.clearSession();
        return of(undefined);
      }),
      finalize(() => (this.refreshing = undefined)),
      shareReplay(1)
    );
    return this.refreshing;
  }
}
