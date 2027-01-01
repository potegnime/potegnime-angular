import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { SlidingPillComponent } from './sliding-pill.component';

@Component({
  imports: [SlidingPillComponent],
  template: `
    <div>
      <app-sliding-pill [current]="current()" />
      @for (option of ['a', 'b']; track option) {
        <span [attr.data-active]="option === current() ? '' : null">{{ option }}</span>
      }
    </div>
  `
})
class PickerComponent {
  public readonly current = signal('a');
}

describe('SlidingPillComponent', () => {
  let fixture: ComponentFixture<PickerComponent>;
  let pill: HTMLElement;

  beforeEach(async () => {
    fixture = TestBed.createComponent(PickerComponent);
    await fixture.whenStable();
    const element: HTMLElement = fixture.nativeElement;
    pill = element.querySelector('app-sliding-pill')!;
    // jsdom has no layout
    element.querySelectorAll('span').forEach((option, index) => {
      Object.defineProperty(option, 'offsetWidth', { value: 50 + index * 10 });
    });
  });

  it('should follow the chosen option', async () => {
    fixture.componentInstance.current.set('b');
    await fixture.whenStable();
    expect(pill.style.width).toBe('60px');
    fixture.componentInstance.current.set('a');
    await fixture.whenStable();
    expect(pill.style.width).toBe('50px');
  });

  it('should hide without a chosen option', async () => {
    fixture.componentInstance.current.set('c');
    await fixture.whenStable();
    expect(pill.style.display).toBe('none');
  });
});
