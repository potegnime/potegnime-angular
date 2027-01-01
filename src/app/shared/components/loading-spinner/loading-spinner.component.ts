import { Component } from '@angular/core';

/** Small inline spinner for busy buttons. Pages use skeletons instead. */
@Component({
  selector: 'app-loading-spinner',
  templateUrl: './loading-spinner.component.html',
  host: { class: 'inline-block size-4.5' }
})
export class LoadingSpinnerComponent {}
