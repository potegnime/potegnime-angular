import { Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { Router, NavigationEnd, RouterOutlet } from '@angular/router';
import { filter, map } from 'rxjs/operators';

import { AuthService } from '@features/auth/services/auth/auth.service';
import { HeaderComponent } from '@layout/header/header.component';
import { FooterComponent } from '@layout/footer/footer.component';
import { AmbientComponent } from '@shared/components/ambient/ambient.component';
import { ConfirmDialogComponent } from '@shared/components/confirm-dialog/confirm-dialog.component';
import { ToastsComponent } from '@shared/components/toasts/toasts.component';
import { AmbientService } from '@shared/services/ambient/ambient.service';
import { underMaintenance } from 'src/environment';

@Component({
  selector: 'app-root',
  templateUrl: './app.component.html',
  imports: [
    HeaderComponent,
    FooterComponent,
    RouterOutlet,
    AmbientComponent,
    ConfirmDialogComponent,
    ToastsComponent
  ]
})
export class AppComponent {
  private readonly router = inject(Router);
  private readonly authService = inject(AuthService);
  private readonly ambientService = inject(AmbientService);

  private readonly path = toSignal(
    this.router.events.pipe(
      filter((event) => event instanceof NavigationEnd),
      map((event) => event.urlAfterRedirects.split(/[?#]/)[0])
    )
  );

  /** Auth pages own the whole screen, without the header and footer. */
  protected readonly isStandalone = computed(() => {
    const path = this.path();
    return (
      !path ||
      ['/login', '/register', '/forgot-password', '/reset-password', '/maintenance'].includes(path)
    );
  });

  constructor() {
    // Only pages with posters are lit
    this.router.events.pipe(filter((event) => event instanceof NavigationEnd)).subscribe(() => {
      if (!['/', '/explore', '/search'].includes(this.path() ?? '')) this.ambientService.clear();
    });

    if (underMaintenance) {
      this.authService.logout(false);
      this.router.navigate(['/maintenance']);
    }
  }

  protected skipToContent(event: Event): void {
    // A plain #content link would navigate to <base href> instead
    event.preventDefault();
    document.getElementById('content')?.focus();
  }
}
