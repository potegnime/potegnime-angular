import { HttpErrorResponse } from '@angular/common/http';
import { Injectable, computed, effect, inject, signal, untracked } from '@angular/core';
import { Observable, firstValueFrom } from 'rxjs';

import { ApplicationDataService } from '@core/services/application-data/application-data.service';
import { BaseHttpService } from '@core/services/base-http/base-http.service';
import { ToastService } from '@core/services/toast/toast.service';
import { AuthDialogService } from '@features/auth/services/auth-dialog/auth-dialog.service';
import { TmdbMovieResponse } from '@models/tmdb-movie-response.interface';
import { WatchlistItem } from '@models/watchlist-item.interface';

type Title = Pick<TmdbMovieResponse, 'id' | 'type'>;

const isSame = (a: Title, b: Title): boolean => a.id === b.id && a.type === b.type;

/** Saved titles of the logged in user. Changes show immediately and are sent to the API in the background. */
@Injectable({ providedIn: 'root' })
export class WatchlistService extends BaseHttpService {
  private readonly authDialog = inject(AuthDialogService);
  private readonly toastService = inject(ToastService);
  private readonly user = inject(ApplicationDataService).user;
  private readonly username = computed(() => this.user()?.username);

  private readonly itemsSignal = signal<WatchlistItem[]>([]);
  private readonly stateSignal = signal<'loading' | 'ready' | 'error'>('loading');
  /** Requests go one after another, so quick clicks can not overtake each other */
  private queue: Promise<unknown> = Promise.resolve();
  private toastId: number | undefined;

  /** The last added first */
  public readonly items = this.itemsSignal.asReadonly();
  public readonly state = this.stateSignal.asReadonly();
  private readonly keys = computed(
    () => new Set(this.items().map((item) => `${item.type}/${item.id}`))
  );

  /** Not watched yet */
  public readonly todo = computed(() => this.items().filter((item) => !item.watchedAt));
  /** The last watched first */
  public readonly watched = computed(() =>
    this.items()
      .filter((item) => item.watchedAt)
      .sort((a, b) => b.watchedAt!.localeCompare(a.watchedAt!))
  );

  constructor() {
    super();
    let owner: string | undefined;
    effect(() => {
      const username = this.username();
      untracked(() => {
        // A list of one user must not stay on screen for the next one
        if (username !== owner) this.itemsSignal.set([]);
        owner = username;
        if (username) this.load();
      });
    });
  }

  public has(title: Title): boolean {
    return this.keys().has(`${title.type}/${title.id}`);
  }

  public load(): void {
    this.stateSignal.set('loading');
    this.enqueue(async () => {
      try {
        this.itemsSignal.set(await firstValueFrom(this.getJson<WatchlistItem[]>('watchlist')));
        this.stateSignal.set('ready');
      } catch {
        this.stateSignal.set('error');
      }
    });
  }

  public search(query: string): Observable<TmdbMovieResponse[]> {
    return this.getJson<TmdbMovieResponse[]>(`watchlist/search?query=${encodeURIComponent(query)}`);
  }

  public toggle(movie: TmdbMovieResponse): void {
    if (this.has(movie)) this.remove(movie);
    else this.save(movie);
  }

  private save(movie: TmdbMovieResponse): void {
    if (!this.user()) {
      this.askForLogin(movie);
      return;
    }
    this.add(movie);
    this.showToast(() => this.toastService.showSuccess('Dodano na seznam'));
  }

  private add(movie: TmdbMovieResponse, watched = false): void {
    const now = new Date().toISOString();
    const item = { ...movie, addedAt: now, watchedAt: watched ? now : null };
    this.itemsSignal.update((items) => [item, ...items.filter((i) => !isSame(i, movie))]);

    this.send(async () => {
      const saved = await firstValueFrom(this.putJson<object, WatchlistItem>(this.url(movie), {}));
      if (watched) await this.sendWatched(movie, true);
      // The API knows more than some of the lists, for example the release date
      this.update(movie, ({ watchedAt }) => ({ ...saved, watchedAt }));
    }, movie);
  }

  public remove(movie: Title): void {
    const item = this.items().find((i) => isSame(i, movie));
    if (!item) return;
    this.itemsSignal.update((items) => items.filter((i) => i !== item));
    this.send(() => firstValueFrom(this.deleteJson(this.url(item))));
    this.showToast(() =>
      this.toastService.showInfo('Odstranjeno s seznama', undefined, {
        label: 'Razveljavi',
        run: () => this.add(item, !!item.watchedAt)
      })
    );
  }

  public setWatched(movie: Title, watched: boolean): void {
    this.update(movie, (item) => ({
      ...item,
      watchedAt: watched ? new Date().toISOString() : null
    }));
    this.send(() => this.sendWatched(movie, watched));
  }

  /** Only the last change matters, and two toasts with the same text would not both show */
  private showToast(show: () => number | undefined): void {
    if (this.toastId !== undefined) this.toastService.dismiss(this.toastId);
    this.toastId = show();
  }

  private sendWatched(movie: Title, watched: boolean): Promise<void> {
    return firstValueFrom(
      this.putJson<{ watched: boolean }, void>(`${this.url(movie)}/watched`, { watched })
    );
  }

  private askForLogin(movie: TmdbMovieResponse): void {
    this.authDialog.open('login', {
      reason: `Prijavite se in »${movie.title}« bo na vašem seznamu.`,
      then: () => this.save(movie)
    });
  }

  private update(movie: Title, change: (item: WatchlistItem) => WatchlistItem): void {
    this.itemsSignal.update((items) =>
      items.map((item) => (isSame(item, movie) ? change(item) : item))
    );
  }

  private url({ type, id }: Title): string {
    return `watchlist/${type}/${id}`;
  }

  private enqueue(task: () => Promise<unknown>): void {
    this.queue = this.queue.then(task, task);
  }

  /** @param adding the title to save after login, when the session turns out to be over */
  private send(task: () => Promise<unknown>, adding?: TmdbMovieResponse): void {
    this.enqueue(async () => {
      try {
        await task();
      } catch (error) {
        const { status, error: body } = error as HttpErrorResponse;
        if (status === 401) {
          if (adding) this.askForLogin(adding);
          return;
        }
        // Other errors are already shown by HttpApiService
        if (status === 409) this.toastService.showError(body.message);
        else if (status === 404) this.toastService.showError('Naslova ni bilo mogoče najti');
        // Back to what is really saved
        this.load();
      }
    });
  }
}
