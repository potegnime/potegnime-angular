import { HttpTestingController } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { ApplicationDataService } from '@core/services/application-data/application-data.service';
import { ToastService } from '@core/services/toast/toast.service';
import { AuthDialogService } from '@features/auth/services/auth-dialog/auth-dialog.service';
import { TmdbMovieResponse } from '@models/tmdb-movie-response.interface';
import { WatchlistService } from './watchlist.service';

const API = 'http://api.test/watchlist';
const movie = (id: number, type: 'movie' | 'tv' = 'movie'): TmdbMovieResponse => ({
  id,
  type,
  title: `Film ${id}`,
  description: '',
  imageUrl: null,
  genres: []
});
const saved = (id: number, more = {}) => ({
  ...movie(id),
  releaseDate: '2020-01-01',
  addedAt: '2026-01-01T00:00:00Z',
  watchedAt: null,
  ...more
});

describe('WatchlistService', () => {
  let service: WatchlistService;
  let backend: HttpTestingController;

  const request = (method: string, url: string) =>
    vi.waitFor(() => backend.expectOne((r) => r.method === method && r.url === url));

  const login = async (items: object[] = []) => {
    const data = TestBed.inject(ApplicationDataService);
    data.fetchApplicationData().subscribe();
    backend.expectOne('http://api.test/application').flush({ user: { username: 'janez' } });
    TestBed.tick();
    (await request('GET', API)).flush(items);
    await vi.waitFor(() => expect(service.state()).toBe('ready'));
  };

  beforeEach(() => {
    service = TestBed.inject(WatchlistService);
    backend = TestBed.inject(HttpTestingController);
  });

  afterEach(() => backend.verify());

  it('should ask a guest to log in and then save the title', async () => {
    const dialog = TestBed.inject(AuthDialogService);
    service.toggle(movie(1));
    expect(dialog.reason()).toContain('Film 1');
    expect(service.has(movie(1))).toBe(false);

    await login();
    dialog.complete();
    expect(service.has(movie(1))).toBe(true);
    expect(service.has(movie(1, 'tv'))).toBe(false);
    (await request('PUT', `${API}/movie/1`)).flush(saved(1));
    await vi.waitFor(() => expect(service.items()[0].releaseDate).toBe('2020-01-01'));
  });

  it('should send quick clicks one after another', async () => {
    await login();
    service.toggle(movie(1));
    service.toggle(movie(1));
    expect(service.items()).toEqual([]);
    const put = await request('PUT', `${API}/movie/1`);
    backend.expectNone((r) => r.method === 'DELETE');
    put.flush(saved(1));
    (await request('DELETE', `${API}/movie/1`)).flush(null);
    expect(service.items()).toEqual([]);
  });

  it('should bring a removed title back with undo, still watched', async () => {
    await login([saved(1, { watchedAt: '2026-02-01T00:00:00Z' })]);
    service.remove(movie(1));
    (await request('DELETE', `${API}/movie/1`)).flush(null);
    TestBed.inject(ToastService).toasts()[0].action!.run();
    expect(service.watched().length).toBe(1);
    (await request('PUT', `${API}/movie/1`)).flush(saved(1));
    const watched = await request('PUT', `${API}/movie/1/watched`);
    expect(watched.request.body).toEqual({ watched: true });
    watched.flush(null);
    await vi.waitFor(() => expect(service.items()[0].releaseDate).toBe('2020-01-01'));
    expect(service.watched().length).toBe(1);
  });

  it('should show only the last toast, undo belongs to the last removed title', async () => {
    await login([saved(1), saved(2)]);
    const toasts = TestBed.inject(ToastService).toasts;
    service.toggle(movie(3));
    expect(toasts().map((t) => t.message)).toEqual(['Dodano na seznam']);
    service.remove(movie(1));
    service.remove(movie(2));
    expect(toasts().map((t) => t.message)).toEqual(['Odstranjeno s seznama']);
    toasts()[0].action!.run();
    expect(service.has(movie(2))).toBe(true);
    expect(service.has(movie(1))).toBe(false);

    (await request('PUT', `${API}/movie/3`)).flush(saved(3));
    (await request('DELETE', `${API}/movie/1`)).flush(null);
    (await request('DELETE', `${API}/movie/2`)).flush(null);
    (await request('PUT', `${API}/movie/2`)).flush(saved(2));
  });

  it('should show what is really saved after an error', async () => {
    await login([saved(1)]);
    service.setWatched(movie(1), true);
    expect(service.todo()).toEqual([]);
    (await request('PUT', `${API}/movie/1/watched`)).flush(null, {
      status: 500,
      statusText: 'Error'
    });
    (await request('GET', API)).flush([saved(1)]);
    await vi.waitFor(() => expect(service.todo().length).toBe(1));
  });

  it('should separate watched titles and clear the list on logout', async () => {
    await login([saved(1), saved(2, { watchedAt: '2026-02-01T00:00:00Z' }), saved(3)]);
    expect(service.todo().map((i) => i.id)).toEqual([1, 3]);
    expect(service.watched().map((i) => i.id)).toEqual([2]);
    TestBed.inject(ApplicationDataService).clearApplicationData();
    TestBed.tick();
    expect(service.items()).toEqual([]);
  });
});
