import { DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, input, output, signal } from '@angular/core';
import { finalize } from 'rxjs';

import { ToastService } from '@core/services/toast/toast.service';
import { Torrent } from '@features/search/models/torrent.interface';
import { SortColumn } from '@features/search/services/sort/sort.service';
import { TorrentFileDownloadService } from '@features/search/services/torrent-file-download/torrent-file-download.service';
import { IconComponent } from '@shared/components/icon/icon.component';
import { LoadingSpinnerComponent } from '@shared/components/loading-spinner/loading-spinner.component';
import { TorrentLogoPipe } from '@shared/pipes/torrent-logo.pipe';
import { TorrentSourcePipe } from '@shared/pipes/torrent-source.pipe';
import { ButtonDirective } from '@shared/ui/button.directive';

/** Torrents with their download buttons. Sorting is up to the parent, the headers only ask for it. */
@Component({
  selector: 'app-torrent-table',
  templateUrl: './torrent-table.component.html',
  imports: [
    DatePipe,
    IconComponent,
    LoadingSpinnerComponent,
    TorrentLogoPipe,
    TorrentSourcePipe,
    ButtonDirective
  ],
  host: { class: 'block' }
})
export class TorrentTableComponent {
  private readonly toastService = inject(ToastService);
  private readonly torrentFileDownloadService = inject(TorrentFileDownloadService);

  public readonly torrents = input.required<Torrent[]>();
  /** Gets a mark in its row */
  public readonly best = input<Torrent | null>(null);
  /** `<column>-<direction>` or `default` */
  public readonly sort = input('default');
  public readonly sortChange = output<string>();

  // The row and not its link: several rows can have the same magnet link
  protected readonly copied = signal<Torrent | null>(null);
  protected readonly downloading = signal<Torrent | null>(null);
  protected readonly columns: { id: SortColumn; label: string; class: string }[] = [
    { id: 'name', label: 'Datoteka', class: 'text-left' },
    { id: 'size', label: 'Velikost', class: 'w-28 text-right' },
    { id: 'seed', label: 'Seeds', class: 'w-24 text-right' },
    { id: 'peer', label: 'Peers', class: 'w-24 text-right' }
  ];

  protected ariaSort(column: SortColumn): 'ascending' | 'descending' | null {
    if (this.sort() === `${column}-asc`) return 'ascending';
    if (this.sort() === `${column}-desc`) return 'descending';
    return null;
  }

  protected sortBy(column: SortColumn): void {
    // Names start at A, numbers start with the largest
    const first = column === 'name' ? 'asc' : 'desc';
    const second = first === 'asc' ? 'desc' : 'asc';
    this.sortChange.emit(`${column}-${this.sort() === `${column}-${first}` ? second : first}`);
  }

  protected sourceUrl(source: string): string | null {
    switch (source) {
      case 'thepiratebay':
        return 'https://thepiratebay.org/';
      case 'yts':
        return 'https://yts.pw/';
      case 'eztv':
        return 'https://eztvx.to/';
      case 'nyaa':
        return 'https://nyaa.si/';
      case 'limetorrents':
        return 'https://www.limetorrents.fun/';
      case 'torrentscsv':
        return 'https://torrents-csv.com/';
      default:
        return null;
    }
  }

  protected displaySePe(value: string | number): string {
    const count = parseInt(String(value));
    return isNaN(count) ? '?' : String(count);
  }

  /** More seeds means a faster and more reliable download. */
  protected seedColor(value: string | number): string {
    const count = parseInt(String(value));
    if (isNaN(count)) return 'text-faint';
    if (count === 0) return 'text-bad';
    return count < 10 ? 'text-warn' : 'text-good';
  }

  /** Providers return dates in different formats, some of them not parsable */
  protected toDate(value: string): Date | null {
    const date = new Date(value);
    return isNaN(date.getTime()) ? null : date;
  }

  protected async copy(torrent: Torrent): Promise<void> {
    try {
      await navigator.clipboard.writeText(torrent.url);
    } catch {
      this.toastService.showError('Kopiranje magnet linka ni uspelo');
      return;
    }
    this.copied.set(torrent);
    setTimeout(() => {
      if (this.copied() === torrent) this.copied.set(null);
    }, 1500);
  }

  protected download(torrent: Torrent): void {
    if (this.downloading()) return;
    this.downloading.set(torrent);
    this.torrentFileDownloadService
      .downloadTorrentFile(torrent.url)
      .pipe(finalize(() => this.downloading.set(null)))
      .subscribe({
        next: (blob) => {
          const url = window.URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = `${torrent.title}.torrent`;
          a.click();
          window.URL.revokeObjectURL(url);
        },
        error: (error: HttpErrorResponse) => {
          this.toastService.showError(
            error.status === 429
              ? 'Preveč prenosov naenkrat. Počakajte minuto ali se prijavite.'
              : 'Prosimo uporabite magnet link',
            'Prenos .torrent datoteke ni uspel'
          );
        }
      });
  }
}
