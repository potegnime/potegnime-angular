import { Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterLinkActive } from '@angular/router';
import { filter, map } from 'rxjs';

import { AuthDialogService } from '@features/auth/services/auth-dialog/auth-dialog.service';
import { AuthService } from '@features/auth/services/auth/auth.service';
import { APP_CONSTANTS } from '@constants/constants';
import { UserService } from '@features/user/services/user/user.service';
import { ApplicationDataService } from '@core/services/application-data/application-data.service';
import { IconComponent } from '@shared/components/icon/icon.component';
import { SearchBarComponent } from '@shared/components/search-bar/search-bar.component';

@Component({
  selector: 'app-nav',
  templateUrl: './nav.component.html',
  imports: [RouterLink, RouterLinkActive, IconComponent, SearchBarComponent]
})
export class NavComponent {
  private readonly authService = inject(AuthService);
  protected readonly authDialog = inject(AuthDialogService);
  private readonly userService = inject(UserService);
  private readonly router = inject(Router);

  protected readonly user = inject(ApplicationDataService).user;
  protected readonly profilePictureUrl = computed(() => {
    const user = this.user();
    return user?.hasPfp
      ? this.userService.buildPfpUrl(user.username)
      : APP_CONSTANTS.DEFAULT_PFP_PATH;
  });

  protected readonly menuItem =
    'flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left text-[0.9375rem] font-medium text-soft transition-colors hover:bg-white/8 hover:text-ink';
  protected readonly tabItem =
    'flex flex-col items-center gap-1 pt-2.5 pb-2 text-xs font-medium transition-colors not-[.text-ink]:text-faint';

  private readonly url = toSignal(
    this.router.events.pipe(
      filter((event) => event instanceof NavigationEnd),
      map(() => this.router.parseUrl(this.router.url))
    ),
    { initialValue: this.router.parseUrl(this.router.url) }
  );
  private readonly path = computed(
    () => '/' + (this.url().root.children['primary']?.segments.join('/') ?? '')
  );

  /** The search page has its own, larger search field */
  protected readonly showSearch = computed(() => this.path() !== '/search');

  private readonly exploreSection = computed(() =>
    this.path() === '/explore' ? (this.url().queryParams['s'] ?? 'popular') : null
  );
  protected readonly links = computed(() => {
    const section = this.exploreSection();
    const isTrending = section === 'trendingMovie' || section === 'trendingTv';
    const isUpcoming = section === 'upcoming';
    return [
      { label: 'Razišči', section: null, active: !!section && !isTrending && !isUpcoming },
      { label: 'Trending', section: 'trendingMovie', active: isTrending },
      { label: 'Kmalu v kinu', section: 'upcoming', active: isUpcoming }
    ];
  });

  protected readonly isWatchlist = computed(() => this.path() === '/watchlist');

  private menuTimer: ReturnType<typeof setTimeout> | undefined;
  private openedByHover = false;

  /** With a mouse the menu opens on hover. Touch and keyboard use the button (popovertarget). */
  protected openMenu(event: PointerEvent, menu: HTMLElement): void {
    if (event.pointerType !== 'mouse') return;
    clearTimeout(this.menuTimer);
    if (menu.matches(':popover-open')) return;
    menu.showPopover();
    this.openedByHover = true;
  }

  /** The delay gives time to cross the gap between the button and the menu */
  protected closeMenuSoon(event: PointerEvent, menu: HTMLElement): void {
    if (event.pointerType !== 'mouse') return;
    clearTimeout(this.menuTimer);
    this.menuTimer = setTimeout(() => {
      if (menu.isConnected) menu.hidePopover();
      this.openedByHover = false;
    }, 200);
  }

  /** A click right after the hover would close the menu that has just opened */
  protected keepMenuOpen(event: MouseEvent): void {
    // Keyboard clicks have no detail
    if (this.openedByHover && event.detail > 0) event.preventDefault();
  }

  protected logout(): void {
    this.authService.logout().subscribe();
  }
}
