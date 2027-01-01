import { Injectable, inject } from '@angular/core';
import { ActivatedRouteSnapshot, CanActivate, Router, RouterStateSnapshot } from '@angular/router';

import { AuthGuard } from '@core/guards/auth.guard';
import { TokenService } from '@core/services/token/token.service';
import { UserService } from '@features/user/services/user/user.service';
import { ToastService } from '@core/services/toast/toast.service';

@Injectable({
  providedIn: 'root'
})
export class UploaderGuard implements CanActivate {
  private readonly userService = inject(UserService);
  private readonly toastService = inject(ToastService);
  private readonly router = inject(Router);
  private readonly tokenService = inject(TokenService);
  private readonly authGuard = inject(AuthGuard);

  canActivate(route: ActivatedRouteSnapshot, state: RouterStateSnapshot) {
    if (!this.tokenService.tokenExists()) return this.authGuard.canActivate(route, state);
    if (this.userService.isUploaderLogged() || this.userService.isAdminLogged()) {
      return true;
    } else {
      this.toastService.showError('Dostop ni dovoljen');
      this.router.navigate(['/']);
      return false;
    }
  }
}
