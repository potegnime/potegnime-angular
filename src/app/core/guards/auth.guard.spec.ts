import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';

import { TokenService } from '@core/services/token/token.service';
import { AuthDialogService } from '@features/auth/services/auth-dialog/auth-dialog.service';
import { authDialogGuard } from './auth-dialog.guard';
import { AuthGuard } from './auth.guard';

@Component({ template: '' })
class PageComponent {}

describe('auth guards', () => {
  let router: Router;
  let dialog: AuthDialogService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          { path: '', pathMatch: 'full', component: PageComponent },
          { path: 'search', component: PageComponent },
          { path: 'settings', component: PageComponent, canActivate: [AuthGuard] },
          { path: 'login', canActivate: [authDialogGuard('login')], children: [] },
          { path: 'reset-password', canActivate: [authDialogGuard('reset-password')], children: [] }
        ])
      ]
    });
    router = TestBed.inject(Router);
    dialog = TestBed.inject(AuthDialogService);
  });

  it('should ask for login over the current page and open the wanted one after it', async () => {
    await router.navigateByUrl('/search');
    await router.navigateByUrl('/settings?a=1');
    expect(router.url).toBe('/search');
    expect(dialog.mode()).toBe('login');

    TestBed.inject(TokenService).setToken('token');
    dialog.show('register');
    dialog.complete();
    await vi.waitFor(() => expect(router.url).toBe('/settings?a=1'));
    expect(dialog.isOpen()).toBe(false);
  });

  it('should show home behind the popup when a protected page is the first one', async () => {
    await router.navigateByUrl('/settings');
    expect(router.url).toBe('/');
    expect(dialog.isOpen()).toBe(true);
  });

  it('should open the popup for /login, but not for logged in users', async () => {
    await router.navigateByUrl('/login');
    expect(router.url).toBe('/');
    expect(dialog.mode()).toBe('login');

    dialog.closed();
    TestBed.inject(TokenService).setToken('token');
    await router.navigateByUrl('/login');
    expect(dialog.isOpen()).toBe(false);
  });

  it('should open the password reset only with a token', async () => {
    await router.navigateByUrl('/reset-password');
    expect(dialog.isOpen()).toBe(false);
    await router.navigateByUrl('/reset-password?token=abc');
    expect(dialog.mode()).toBe('reset-password');
    expect(dialog.resetToken).toBe('abc');
  });
});
