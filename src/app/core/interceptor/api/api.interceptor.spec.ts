import {
  HTTP_INTERCEPTORS,
  HttpClient,
  provideHttpClient,
  withInterceptorsFromDi
} from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { TokenService } from '@core/services/token/token.service';
import { AuthDialogService } from '@features/auth/services/auth-dialog/auth-dialog.service';
import { ApiInterceptor } from './api.interceptor';

const DENIED = { status: 401, statusText: 'Unauthorized' };

describe('ApiInterceptor', () => {
  let http: HttpClient;
  let backend: HttpTestingController;
  let tokens: TokenService;
  let dialog: AuthDialogService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptorsFromDi()),
        provideHttpClientTesting(),
        { provide: HTTP_INTERCEPTORS, useClass: ApiInterceptor, multi: true }
      ]
    });
    http = TestBed.inject(HttpClient);
    backend = TestBed.inject(HttpTestingController);
    tokens = TestBed.inject(TokenService);
    dialog = TestBed.inject(AuthDialogService);
  });

  afterEach(() => backend.verify());

  it('should repeat all waiting requests with one new token', () => {
    tokens.setToken('old');
    const results: unknown[] = [];
    http.get('/a').subscribe((r) => results.push(r));
    http.get('/b').subscribe((r) => results.push(r));
    backend.expectOne('/a').flush(null, DENIED);
    backend.expectOne('/b').flush(null, DENIED);
    backend.expectOne('http://api.test/auth/refresh').flush({ accessToken: 'new' });

    for (const url of ['/a', '/b']) {
      const retry = backend.expectOne(url);
      expect(retry.request.headers.get('Authorization')).toBe('Bearer new');
      retry.flush(url);
    }
    expect(results).toEqual(['/a', '/b']);
  });

  it('should go on as a guest when the session is over', () => {
    tokens.setToken('old');
    let result: unknown;
    http.get('/search').subscribe((r) => (result = r));
    backend.expectOne('/search').flush(null, DENIED);
    backend.expectOne('http://api.test/auth/refresh').flush(null, DENIED);

    const retry = backend.expectOne('/search');
    expect(retry.request.headers.has('Authorization')).toBe(false);
    retry.flush('found');
    expect(result).toBe('found');
    expect(tokens.tokenExists()).toBe(false);
    expect(dialog.isOpen()).toBe(false);
  });

  it('should ask a guest to log in only when the API needs it', () => {
    http.post('/auth/login', {}).subscribe({ error: () => undefined });
    backend.expectOne('/auth/login').flush(null, DENIED);
    expect(dialog.isOpen()).toBe(false);

    http.get('/user').subscribe({ error: () => undefined });
    backend.expectOne('/user').flush(null, DENIED);
    expect(dialog.mode()).toBe('login');
  });
});
