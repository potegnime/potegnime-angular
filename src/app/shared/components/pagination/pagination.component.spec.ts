import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { PaginationComponent } from './pagination.component';

describe('PaginationComponent', () => {
  async function render(page: number, pageCount: number) {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    const fixture = TestBed.createComponent(PaginationComponent);
    fixture.componentRef.setInput('page', page);
    fixture.componentRef.setInput('pageCount', pageCount);
    await fixture.whenStable();
    const element = fixture.nativeElement as HTMLElement;
    return {
      element,
      items: [...element.querySelectorAll('nav > :not([rel])')].map((item) =>
        item.textContent?.trim()
      )
    };
  }

  it('should show pages around the current one', async () => {
    const { element, items } = await render(6, 12);
    expect(items).toEqual(['1', '…', '5', '6', '7', '…', '12']);
    expect(element.querySelector('[aria-current=page]')?.textContent?.trim()).toBe('6');
  });

  it('should not hide a single page behind a gap', async () => {
    expect((await render(4, 5)).items).toEqual(['1', '2', '3', '4', '5']);
  });

  it('should only link forward on the first page and not exist for one page', async () => {
    const { element } = await render(1, 3);
    expect(element.querySelector('[rel=prev]')).toBeNull();
    expect(element.querySelector('[rel=next]')).not.toBeNull();
    TestBed.resetTestingModule();
    expect((await render(1, 1)).element.querySelector('nav')).toBeNull();
  });
});
