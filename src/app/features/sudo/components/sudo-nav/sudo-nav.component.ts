import { Component, computed, inject } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';

import { AuthService } from '@features/auth/services/auth/auth.service';
import { ApplicationDataService } from '@core/services/application-data/application-data.service';

@Component({
  selector: 'app-sudo-nav',
  templateUrl: './sudo-nav.component.html',
  imports: [RouterLink, RouterLinkActive]
})
export class SudoNavComponent {
  private readonly authService = inject(AuthService);
  private readonly user = inject(ApplicationDataService).user;

  protected readonly links = computed(() => {
    const user = this.user();
    if (!user) return [];
    const isAdmin = user.role === 'admin';
    return [
      { label: 'Moj profil', url: ['/u', user.username] },
      { label: 'Nastavitve', url: ['/settings'] },
      ...(isAdmin || user.role === 'uploader'
        ? [{ label: 'Ustvari torrent', url: ['/create'] }]
        : []),
      ...(isAdmin ? [{ label: 'Administracija', url: ['/admin'] }] : [])
    ];
  });

  protected logout(): void {
    this.authService.logout().subscribe();
  }
}
