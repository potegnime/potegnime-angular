import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

import { NavComponent } from '@layout/nav/nav.component';
import { LogoComponent } from '@shared/components/logo/logo.component';

@Component({
  selector: 'app-header',
  templateUrl: './header.component.html',
  imports: [NavComponent, RouterLink, LogoComponent]
})
export class HeaderComponent {}
