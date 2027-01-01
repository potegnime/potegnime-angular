import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

import { IconComponent } from '@shared/components/icon/icon.component';
import { ButtonDirective } from '@shared/ui/button.directive';

@Component({
  selector: 'app-donate-page',
  templateUrl: './donate-page.component.html',
  imports: [RouterLink, IconComponent, ButtonDirective]
})
export class DonatePageComponent {}
