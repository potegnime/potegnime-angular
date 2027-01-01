import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';

import { TokenService } from '@core/services/token/token.service';
import {
  AuthDialogMode,
  AuthDialogService
} from '@features/auth/services/auth-dialog/auth-dialog.service';

/** Addresses such as /login have no page of their own, they open the popup over home */
export const authDialogGuard =
  (mode: AuthDialogMode): CanActivateFn =>
  (route) => {
    const authDialog = inject(AuthDialogService);
    // Only the link from the email has a token, without it there is nothing to reset
    const token = route.queryParamMap.get('token');
    if (!inject(TokenService).tokenExists() && (mode !== 'reset-password' || token)) {
      authDialog.resetToken = token;
      authDialog.open(mode);
    }
    return inject(Router).createUrlTree(['/']);
  };
