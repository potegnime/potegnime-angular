import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';

import { TokenService } from '@core/services/token/token.service';
import { LogoComponent } from '@shared/components/logo/logo.component';

@Component({
  selector: 'app-footer',
  templateUrl: './footer.component.html',
  imports: [RouterLink, LogoComponent],
  // With the bottom tab bar on screen, its links live in the user menu instead
  host: { '[class]': "isLoggedIn() ? 'max-md:hidden' : ''" }
})
export class FooterComponent {
  private readonly tokenService = inject(TokenService);
  protected readonly isLoggedIn = computed(() => this.tokenService.tokenExists());
}
