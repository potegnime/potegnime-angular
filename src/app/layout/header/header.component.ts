import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';

import { TokenService } from '@core/services/token/token.service';
import { NavComponent } from '@layout/nav/nav.component';
import { LogoComponent } from '@shared/components/logo/logo.component';
import { ButtonDirective } from '@shared/ui/button.directive';

@Component({
  selector: 'app-header',
  templateUrl: './header.component.html',
  imports: [NavComponent, RouterLink, LogoComponent, ButtonDirective]
})
export class HeaderComponent {
  private readonly tokenService = inject(TokenService);
  protected readonly isLoggedIn = computed(() => this.tokenService.tokenExists());
}
