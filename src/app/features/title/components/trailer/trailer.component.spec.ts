import { TestBed } from '@angular/core/testing';

import { TrailerComponent } from './trailer.component';

describe('TrailerComponent', () => {
  it('should load the player only while the popup is open', async () => {
    const fixture = TestBed.createComponent(TrailerComponent);
    fixture.componentRef.setInput('url', 'https://www.youtube.com/watch?v=w0HgHet0sxg');
    fixture.componentRef.setInput('heading', 'Dune');
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    const dialog = element.querySelector('dialog')!;
    dialog.showModal = () => dialog.setAttribute('open', '');
    dialog.close = () => {
      dialog.removeAttribute('open');
      dialog.dispatchEvent(new Event('close'));
    };
    dialog.getAnimations = () => [];
    const player = () => element.querySelector('iframe');

    expect(player()).toBeNull();

    element.querySelector('button')!.click();
    fixture.detectChanges();
    expect(player()?.src).toContain('youtube-nocookie.com/embed/w0HgHet0sxg?');

    element.querySelector<HTMLElement>('[aria-label="Zapri"]')!.click();
    await new Promise((resolve) => setTimeout(resolve));
    fixture.detectChanges();
    expect(player()).toBeNull();
  });
});
