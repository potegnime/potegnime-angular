import { Component, computed, inject, input } from '@angular/core';

import { TmdbMovieResponse } from '@models/tmdb-movie-response.interface';
import { IconComponent } from '@shared/components/icon/icon.component';
import { WatchlistService } from '@shared/services/watchlist/watchlist.service';

/** Bookmark that saves a title to the watchlist. Guests are asked to log in first. */
@Component({
  selector: 'app-save-button',
  imports: [IconComponent],
  template: `
    <button
      type="button"
      class="grid size-10 place-items-center rounded-full bg-black/65 text-white transition duration-200 ease-out hover:bg-black/85 active:scale-90 motion-reduce:transform-none"
      [attr.aria-pressed]="isSaved()"
      [attr.aria-label]="'Na mojem seznamu: ' + movie().title"
      [title]="isSaved() ? 'Odstrani s seznama' : 'Shrani na seznam'"
      (click)="watchlist.toggle(movie())"
    >
      <app-icon [name]="isSaved() ? 'bookmark-fill' : 'bookmark'" />
    </button>
  `,
  host: { class: 'block', '[attr.data-saved]': "isSaved() ? '' : null" }
})
export class SaveButtonComponent {
  protected readonly watchlist = inject(WatchlistService);

  public readonly movie = input.required<TmdbMovieResponse>();
  protected readonly isSaved = computed(() => this.watchlist.has(this.movie()));
}
