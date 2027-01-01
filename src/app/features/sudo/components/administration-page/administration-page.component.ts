import { DatePipe } from '@angular/common';
import { Component, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { catchError, map, of } from 'rxjs';

import { SearchService } from '@features/search/services/search/search.service';
import { TorrentSourcePipe } from '@shared/pipes/torrent-source.pipe';
import { SudoNavComponent } from '@features/sudo/components/sudo-nav/sudo-nav.component';
import { UserControlComponent } from '@features/sudo/components/user-control/user-control.component';

@Component({
  selector: 'app-administration-page',
  templateUrl: './administration-page.component.html',
  imports: [DatePipe, TorrentSourcePipe, SudoNavComponent, UserControlComponent]
})
export class AdministrationPageComponent {
  /** null when the scraper does not answer */
  protected readonly sources = toSignal(
    inject(SearchService)
      .getStatus()
      .pipe(
        map(({ sources }) => sources),
        catchError(() => of(null))
      ),
    { initialValue: [] }
  );
}
