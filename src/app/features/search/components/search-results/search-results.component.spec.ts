import { ComponentFixture, TestBed } from '@angular/core/testing';

import { RouterTestingHarness } from '@angular/router/testing';
import { provideRouter } from '@angular/router';
import { Subject, of } from 'rxjs';

import { SearchService } from '@features/search/services/search/search.service';
import { TorrentFileDownloadService } from '@features/search/services/torrent-file-download/torrent-file-download.service';
import { SearchResultsComponent } from './search-results.component';

describe('SearchPageComponent', () => {
  let component: SearchResultsComponent;
  let fixture: ComponentFixture<SearchResultsComponent>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [SearchResultsComponent]
    });
    fixture = TestBed.createComponent(SearchResultsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});

describe('SearchResultsComponent with equal magnet links', () => {
  const row = { time: '', size: '1 GB', url: 'magnet:?xt=same', seeds: 1, peers: 1, imdb: '' };

  it('should show progress only in the clicked row', async () => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([{ path: 'search', component: SearchResultsComponent }]),
        {
          provide: TorrentFileDownloadService,
          useValue: { downloadTorrentFile: () => new Subject() }
        }
      ]
    });
    vi.spyOn(TestBed.inject(SearchService), 'searchTorrents').mockReturnValue(
      of({ a: [{ ...row, title: 'A' }], b: [{ ...row, title: 'B' }] })
    );
    const harness = await RouterTestingHarness.create('/search?q=x');
    await harness.fixture.whenStable();
    const element = harness.routeNativeElement!;
    const buttons = element.querySelectorAll<HTMLButtonElement>('tbody button[title^="Prenesi"]');
    expect(buttons.length).toBe(2);

    buttons[1].click();
    await harness.fixture.whenStable();

    expect([...buttons].map((button) => button.getAttribute('aria-busy'))).toEqual([
      'false',
      'true'
    ]);
  });
});

describe('SearchResultsComponent paging', () => {
  it('should show 25 results per page and go back to the first page after sorting', async () => {
    TestBed.configureTestingModule({
      providers: [provideRouter([{ path: 'search', component: SearchResultsComponent }])]
    });
    const torrents = Array.from({ length: 60 }, (_, i) => ({
      title: `Film ${i + 1}`,
      time: '',
      size: '1 GB',
      url: `magnet:${i}`,
      seeds: 100 - i,
      peers: 1,
      imdb: ''
    }));
    const search = vi
      .spyOn(TestBed.inject(SearchService), 'searchTorrents')
      .mockReturnValue(of({ yts: torrents }));
    const harness = await RouterTestingHarness.create('/search?q=film&page=3');
    await harness.fixture.whenStable();
    const element = harness.routeNativeElement!;
    const titles = () =>
      [...element.querySelectorAll('tbody p[title]')].map((p) => p.textContent?.trim());
    expect(titles()).toEqual(Array.from({ length: 10 }, (_, i) => `Film ${i + 51}`));

    element.querySelector<HTMLAnchorElement>('[rel=prev]')!.click();
    await harness.fixture.whenStable();
    expect(titles()[0]).toBe('Film 26');
    expect(titles().length).toBe(25);

    element.querySelectorAll<HTMLButtonElement>('thead button')[2].click();
    await harness.fixture.whenStable();
    expect(titles()[0]).toBe('Film 1');
    expect(search).toHaveBeenCalledTimes(1);
  });
});
