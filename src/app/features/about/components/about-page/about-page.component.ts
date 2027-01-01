import { Component } from '@angular/core';

import { ButtonDirective } from '@shared/ui/button.directive';

@Component({
  selector: 'app-about-page',
  templateUrl: './about-page.component.html',
  imports: [ButtonDirective]
})
export class AboutPageComponent {}
