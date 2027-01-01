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
