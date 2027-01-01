import { Component } from '@angular/core';

/** Wordmark, always in one colour and sized by the height set on the host. */
@Component({
  selector: 'app-logo',
  templateUrl: './logo.component.html',
  host: { class: 'block text-white' }
})
export class LogoComponent {}
