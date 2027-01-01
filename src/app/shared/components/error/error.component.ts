import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';

import { ButtonDirective } from '@shared/ui/button.directive';

@Component({
  selector: 'app-error',
  templateUrl: './error.component.html',
  imports: [RouterLink, ButtonDirective]
})
export class ErrorComponent {
  public readonly errorCode = input(404);
  public readonly errorMessage = input('Ta stran ne obstaja.');
}
