import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';

import { TokenService } from '@core/services/token/token.service';
import { IconComponent } from '@shared/components/icon/icon.component';
import { ButtonDirective } from '@shared/ui/button.directive';

@Component({
  selector: 'app-donate-page',
  templateUrl: './donate-page.component.html',
  imports: [RouterLink, IconComponent, ButtonDirective]
})
export class DonatePageComponent {
  private readonly tokenService = inject(TokenService);
  protected readonly isLoggedIn = computed(() => this.tokenService.tokenExists());
}
