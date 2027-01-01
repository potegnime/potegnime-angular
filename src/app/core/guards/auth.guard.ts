import { Injectable, inject } from '@angular/core';
import {
  ActivatedRouteSnapshot,
  CanActivate,
  Router,
  RouterStateSnapshot,
  UrlTree
} from '@angular/router';

import { TokenService } from '@core/services/token/token.service';
import { AuthDialogService } from '@features/auth/services/auth-dialog/auth-dialog.service';

/** Pages that need an account. Guests get the login popup, and the page opens after login. */
@Injectable({
  providedIn: 'root'
})
export class AuthGuard implements CanActivate {
  private readonly tokenService = inject(TokenService);
  private readonly authDialog = inject(AuthDialogService);
  private readonly router = inject(Router);

  canActivate(_route: ActivatedRouteSnapshot, state: RouterStateSnapshot): boolean | UrlTree {
    if (this.tokenService.tokenExists()) return true;

    this.authDialog.open('login', { returnUrl: state.url });
    // Stay on the current page, or show home behind the popup when this is the first one
    return this.router.navigated ? false : this.router.createUrlTree(['/']);
  }
}
