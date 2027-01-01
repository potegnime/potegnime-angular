import { ComponentFixture, TestBed } from '@angular/core/testing';

import { TmdbMovieResponse } from '@models/tmdb-movie-response.interface';
import { AmbientService } from '@shared/services/ambient/ambient.service';
import { HomeHeaderComponent } from './home-header.component';

describe('HomeHeaderComponent', () => {
  let component: HomeHeaderComponent;
  let fixture: ComponentFixture<HomeHeaderComponent>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [HomeHeaderComponent]
    });
    fixture = TestBed.createComponent(HomeHeaderComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should take turns in front and stop while the user points at the posters', () => {
    vi.useFakeTimers();
    vi.stubGlobal('matchMedia', () => ({ matches: true }));
    const movie = (title: string) => ({ title, imageUrl: `/${title}.jpg` }) as TmdbMovieResponse;
    fixture.componentRef.setInput('featured', [movie('a'), movie('b'), movie('c')]);
    fixture.detectChanges();
    const ambient = TestBed.inject(AmbientService);
    const stack = fixture.nativeElement.querySelector('.group\\/stack') as HTMLElement;
    const front = () => stack.querySelector('.z-20')?.getAttribute('aria-label');
    const wait = (ms: number) => {
      vi.advanceTimersByTime(ms);
      fixture.detectChanges();
    };

    expect(front()).toBe('a');
    wait(5000);
    expect(front()).toBe('b');
    wait(100);
    expect(ambient.poster()).toBe('/b.jpg');

    stack.dispatchEvent(new Event('mouseenter'));
    fixture.detectChanges();
    wait(20000);
    expect(front()).toBe('b');

    stack.dispatchEvent(new Event('mouseleave'));
    fixture.detectChanges();
    wait(5000);
    expect(front()).toBe('c');
    wait(5000);
    expect(front()).toBe('a');

    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
