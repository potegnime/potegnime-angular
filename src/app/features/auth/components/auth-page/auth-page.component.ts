import { Component } from '@angular/core';
import { RouterLink, RouterOutlet } from '@angular/router';

import { LogoComponent } from '@shared/components/logo/logo.component';

@Component({
  selector: 'app-auth-page',
  templateUrl: './auth-page.component.html',
  imports: [RouterOutlet, RouterLink, LogoComponent]
})
export class AuthPageComponent {}
