import { DatePipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { EMPTY, Subject, catchError, debounceTime, map, startWith, switchMap } from 'rxjs';

import { AdminService } from '@features/sudo/services/admin/admin.service';
import { UserService } from '@features/user/services/user/user.service';
import { APP_CONSTANTS } from '@constants/constants';
import { GetUserModel } from '@models/get-user.interface';
import { ToastService } from '@core/services/toast/toast.service';
import { ConfirmService } from '@shared/services/confirm/confirm.service';
import { plural } from '@shared/helpers/plural';
import { ButtonDirective } from '@shared/ui/button.directive';
import { FieldDirective, SelectDirective } from '@shared/ui/field.directive';

/** List of all users with search, role change and delete */
@Component({
  selector: 'app-user-control',
  templateUrl: './user-control.component.html',
  imports: [DatePipe, RouterLink, ButtonDirective, FieldDirective, SelectDirective]
})
export class UserControlComponent {
  private readonly adminService = inject(AdminService);
  private readonly userService = inject(UserService);
  private readonly toastService = inject(ToastService);
  private readonly confirmService = inject(ConfirmService);

  private readonly typed$ = new Subject<void>();
  private readonly load$ = new Subject<number>();
  private page = 1;

  protected readonly query = signal('');
  protected readonly users = signal<GetUserModel[]>([]);
  protected readonly total = signal(0);
  protected readonly state = signal<'loading' | 'ready' | 'error'>('loading');
  protected readonly hasMore = computed(() => this.users().length < this.total());
  protected readonly countLabel = computed(
    () =>
      `${this.total()} ${plural(this.total(), 'uporabnik', 'uporabnika', 'uporabniki', 'uporabnikov')}`
  );
  protected readonly roles = [
    { value: 'user', label: 'Uporabnik' },
    { value: 'uploader', label: 'Nalagalec' },
    { value: 'admin', label: 'Administrator' }
  ];

  constructor() {
    this.typed$.pipe(debounceTime(250), takeUntilDestroyed()).subscribe(() => this.load$.next(1));

    // switchMap: an older, slower answer never replaces a newer one
    this.load$
      .pipe(
        startWith(1),
        switchMap((page) => {
          this.state.set('loading');
          return this.adminService.searchUsers(this.query().trim(), page).pipe(
            map((result) => ({ page, ...result })),
            catchError(() => {
              this.state.set('error');
              return EMPTY;
            })
          );
        }),
        takeUntilDestroyed()
      )
      .subscribe(({ page, total, users }) => {
        this.page = page;
        this.total.set(total);
        this.users.update((shown) => (page === 1 ? users : [...shown, ...users]));
        this.state.set('ready');
      });
  }

  protected onSearch(event: Event): void {
    this.query.set((event.target as HTMLInputElement).value);
    this.typed$.next();
  }

  protected loadMore(): void {
    this.load$.next(this.page + 1);
  }

  protected pictureUrl(user: GetUserModel): string {
    return user.hasPfp
      ? this.userService.buildPfpUrl(user.username)
      : APP_CONSTANTS.DEFAULT_PFP_PATH;
  }

  protected async onRoleChange(user: GetUserModel, select: HTMLSelectElement): Promise<void> {
    const role = this.roles.find(({ value }) => value === select.value)!;
    const undo = () => (select.value = user.role.toLowerCase());

    const confirmed = await this.confirmService.ask({
      title: 'Sprememba vloge',
      message: `Uporabnik ${user.username} bo imel vlogo ${role.label}.`,
      action: 'Spremeni vlogo'
    });
    if (!confirmed) {
      undo();
      return;
    }

    this.adminService.updateRole({ username: user.username, roleName: role.value }).subscribe({
      next: () => {
        this.toastService.showSuccess(
          `Vloga uporabnika ${user.username} uspešno nastavljena na ${role.label}`
        );
        this.users.update((users) =>
          users.map((shown) =>
            shown.username === user.username
              ? { ...shown, role: role.value as GetUserModel['role'] }
              : shown
          )
        );
      },
      error: undo
    });
  }

  protected async onDelete(user: GetUserModel): Promise<void> {
    const confirmed = await this.confirmService.ask({
      title: 'Izbris uporabnika',
      message: `Ali ste prepričani, da želite izbrisati uporabnika ${user.username}?`,
      action: 'Izbriši uporabnika'
    });
    if (!confirmed) return;

    this.adminService.deleteProfileAdmin(user.username).subscribe({
      next: () => {
        this.toastService.showSuccess('Profil uspešno izbrisan');
        // From the start: every page after the deleted user has moved by one
        this.load$.next(1);
      },
      error: (error) => {
        if (error.status === 404) this.toastService.showError('Uporabnik ne obstaja');
      }
    });
  }
}
