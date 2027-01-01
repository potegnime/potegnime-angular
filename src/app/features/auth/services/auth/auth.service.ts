import { Injectable, inject } from '@angular/core';
import { ActivatedRouteSnapshot, Router } from '@angular/router';
import { catchError, Observable, map, switchMap, tap, throwError } from 'rxjs';

import { AdminGuard } from '@core/guards/admin.guard';
import { AuthGuard } from '@core/guards/auth.guard';
import { UploaderGuard } from '@core/guards/uploader.guard';
import { TokenService } from '@core/services/token/token.service';
import { AuthDialogService } from '@features/auth/services/auth-dialog/auth-dialog.service';
import { BaseHttpService } from '@core/services/base-http/base-http.service';
import { ApplicationDataService } from '@core/services/application-data/application-data.service';
import { UserRegisterDto } from '@features/auth/models/user-register.interface';
import { UserLoginDto } from '@features/auth/models/user-login.interface';
import { ForgotPasswordDto } from '@features/auth/models/forgot-password.interface';
import { ResetPasswordDto } from '@features/auth/models/reset-password.interface';
import { JwtTokenResponse } from '@models/jwt-token-response.interface';
import { ToastService } from '@core/services/toast/toast.service';

@Injectable({
  providedIn: 'root'
})
export class AuthService extends BaseHttpService {
  private readonly router = inject(Router);
  private readonly toastService = inject(ToastService);
  private readonly tokenService = inject(TokenService);
  private readonly authDialog = inject(AuthDialogService);
  private readonly applicationDataService = inject(ApplicationDataService);

  public login(userLoginDto: UserLoginDto): Observable<JwtTokenResponse> {
    return this.postJson<UserLoginDto, JwtTokenResponse>('auth/login', userLoginDto).pipe(
      tap((res) => {
        this.tokenService.setToken(res.accessToken);
      }),
      switchMap((res) => this.applicationDataService.fetchApplicationData().pipe(map(() => res)))
    );
  }

  public register(userRegisterDto: UserRegisterDto): Observable<JwtTokenResponse> {
    return this.postJson<UserRegisterDto, JwtTokenResponse>('auth/register', userRegisterDto).pipe(
      tap((res) => {
        this.tokenService.setToken(res.accessToken);
      }),
      switchMap((res) => this.applicationDataService.fetchApplicationData().pipe(map(() => res)))
    );
  }

  public refreshToken(): Observable<JwtTokenResponse> {
    return this.postJson<any, JwtTokenResponse>(`auth/refresh`, {}).pipe(
      tap((res) => {
        this.tokenService.setToken(res.accessToken);
      })
    );
  }

  public logout(showToast: boolean = true): Observable<void> {
    return this.postJson<any, void>('auth/logout', {}).pipe(
      tap(() => {
        this.leaveSession();
        if (showToast) this.toastService.showSuccess('Odjava uspešna');
      }),
      catchError((err) => {
        this.leaveSession();
        return throwError(() => err);
      })
    );
  }

  /** The user goes on as a guest */
  public clearSession(): void {
    this.tokenService.deleteToken();
    this.applicationDataService.clearApplicationData();
  }

  /** For when the account is gone (logout, deleted profile) */
  public leaveSession(): void {
    this.clearSession();
    this.router.navigate(['/']);
  }

  /** The API wants an account for what this page does: log in and come back */
  public requireLogin(): void {
    const returnUrl = this.router.url;
    this.clearSession();
    // Pages open to guests stay on screen
    if (this.isProtectedPage()) this.router.navigate(['/']);
    this.authDialog.open('login', { returnUrl });
  }

  private isProtectedPage(): boolean {
    const guards: unknown[] = [AuthGuard, AdminGuard, UploaderGuard];
    let route: ActivatedRouteSnapshot | null = this.router.routerState.snapshot.root;
    for (; route; route = route.firstChild) {
      if (route.routeConfig?.canActivate?.some((guard) => guards.includes(guard))) return true;
    }
    return false;
  }

  public forgotPassword(forgorPasswordDto: ForgotPasswordDto): Observable<any> {
    return this.postJson<ForgotPasswordDto, any>(`auth/forgotPassword`, forgorPasswordDto);
  }

  public resetPassword(resetPasswordDto: ResetPasswordDto): Observable<JwtTokenResponse> {
    return this.postJson<ResetPasswordDto, JwtTokenResponse>(
      `auth/resetPassword`,
      resetPasswordDto
    );
  }
}
