import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AuthDialogService } from '@features/auth/services/auth-dialog/auth-dialog.service';
import { AuthDialogComponent } from './auth-dialog.component';

describe('AuthDialogComponent', () => {
  let fixture: ComponentFixture<AuthDialogComponent>;
  let service: AuthDialogService;
  const field = (id: string) => fixture.nativeElement.querySelector(`#${id}`) as HTMLInputElement;

  beforeEach(async () => {
    // Missing in jsdom
    HTMLDialogElement.prototype.showModal = function () {
      this.setAttribute('open', '');
      this.querySelector<HTMLElement>('[autofocus]')?.focus();
    };
    fixture = TestBed.createComponent(AuthDialogComponent);
    document.body.append(fixture.nativeElement);
    service = TestBed.inject(AuthDialogService);
    service.open('login');
    await fixture.whenStable();
  });

  afterEach(() => fixture.nativeElement.remove());

  it('should not cancel a press inside, or a click would not focus the field', () => {
    // jsdom has no layout, every point is on the edge of the dialog
    const press = new MouseEvent('pointerdown', { bubbles: true, cancelable: true });
    field('password').dispatchEvent(press);
    expect(press.defaultPrevented).toBe(false);
  });

  it('should focus the first field of the next form', async () => {
    field('password').focus();
    service.show('forgot-password');
    await fixture.whenStable();
    expect(document.activeElement).toBe(field('email'));
  });
});
