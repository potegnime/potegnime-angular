import { Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { DatePipe } from '@angular/common';
import { EMPTY, catchError, map, switchMap } from 'rxjs';

import { UserService } from '@features/user/services/user/user.service';
import { SudoNavComponent } from '@features/sudo/components/sudo-nav/sudo-nav.component';
import { UserModel } from '@models/user.interface';
import { GetUserModel } from '@models/get-user.interface';
import { countryName } from '@shared/helpers/countries';
import { APP_CONSTANTS } from '@constants/constants';
import { ApplicationDataService } from '@core/services/application-data/application-data.service';

@Component({
  selector: 'app-user-page',
  templateUrl: './user-page.component.html',
  imports: [SudoNavComponent, DatePipe, RouterLink]
})
export class UserPageComponent {
  private readonly router = inject(Router);
  private readonly userService = inject(UserService);
  private readonly me = inject(ApplicationDataService).user;

  private readonly username = signal<string | null>(null);
  private readonly otherUser = signal<GetUserModel | null>(null);

  protected readonly isMyPage = computed(
    () => !!this.me() && this.me()?.username === this.username()
  );
  protected readonly user = computed<UserModel | GetUserModel | null>(() =>
    this.isMyPage() ? (this.me() ?? null) : this.otherUser()
  );
  protected readonly profilePictureUrl = computed(() => {
    const user = this.user();
    return user?.hasPfp
      ? this.userService.buildPfpUrl(user.username)
      : APP_CONSTANTS.DEFAULT_PFP_PATH;
  });
  protected readonly role = computed(() => {
    switch (this.user()?.role) {
      case 'admin':
        return 'Administrator';
      case 'uploader':
        return 'Nalagalec';
      default:
        return 'Uporabnik';
    }
  });

  protected readonly country = computed(() => {
    const code = this.user()?.country;
    return code ? countryName(code) : null;
  });

  constructor() {
    inject(ActivatedRoute)
      .paramMap.pipe(
        map((params) => params.get('username')!),
        switchMap((username) => {
          this.username.set(username);
          this.otherUser.set(null);
          if (this.isMyPage()) return EMPTY;
          return this.userService.getUserByUsername(username).pipe(
            catchError((error) => {
              if (error.status === 404) this.router.navigate(['404']);
              return EMPTY;
            })
          );
        }),
        takeUntilDestroyed()
      )
      .subscribe((user) => this.otherUser.set(user));
  }
}
