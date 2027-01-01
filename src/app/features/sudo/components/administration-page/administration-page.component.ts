import { Component, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';

import { RecommendService } from '@shared/services/recommend/recommend.service';
import { SudoNavComponent } from '@features/sudo/components/sudo-nav/sudo-nav.component';
import { UserControlComponent } from '@features/sudo/components/user-control/user-control.component';
import { ToastService } from '@core/services/toast/toast.service';
import { ButtonDirective } from '@shared/ui/button.directive';
import { FieldDirective, SelectDirective } from '@shared/ui/field.directive';

type RecommendationType = 'movie' | 'series';

@Component({
  selector: 'app-administration-page',
  templateUrl: './administration-page.component.html',
  imports: [
    ReactiveFormsModule,
    SudoNavComponent,
    UserControlComponent,
    ButtonDirective,
    FieldDirective,
    SelectDirective
  ]
})
export class AdministrationPageComponent {
  private readonly recommendService = inject(RecommendService);
  private readonly formBuilder = inject(NonNullableFormBuilder);
  private readonly toastService = inject(ToastService);

  protected readonly setRecommendationForm = this.formBuilder.group({
    date: [this.getFormattedDate(), Validators.required],
    type: ['movie' as RecommendationType, Validators.required],
    name: ['', Validators.required]
  });
  /** A title is already saved for the selected date and type */
  protected readonly hasRecommendation = signal(false);

  constructor() {
    this.loadRecommendation();
  }

  protected loadRecommendation(): void {
    const { date, type } = this.setRecommendationForm.getRawValue();
    if (!date) return;
    this.recommendService.getAdminRecommendation(date, type).subscribe({
      next: (response) => this.showRecommendation(response.name),
      // 404: not set yet
      error: () => this.showRecommendation('')
    });
  }

  protected onSetRecommendationFormSubmit(): void {
    if (this.setRecommendationForm.invalid) {
      this.toastService.showError('Vnesite datum in naslov');
      return;
    }
    const recommendation = this.setRecommendationForm.getRawValue();
    this.recommendService.setAdminRecommendation(recommendation).subscribe({
      next: () => {
        this.hasRecommendation.set(true);
        this.toastService.showSuccess(
          recommendation.type === 'movie'
            ? 'Izbrani film dneva uspešno nastavljen'
            : 'Izbrana serija dneva uspešno nastavljena'
        );
      },
      error: () => undefined
    });
  }

  protected onDeleteRecommendation(): void {
    const { date, type } = this.setRecommendationForm.getRawValue();
    this.recommendService.deleteAdminRecommendation(date, type).subscribe({
      next: () => {
        this.showRecommendation('');
        this.toastService.showSuccess(
          type === 'movie'
            ? 'Izbrani film dneva uspešno izbrisan'
            : 'Izbrana serija dneva uspešno izbrisana'
        );
      },
      error: () => undefined
    });
  }

  private showRecommendation(name: string): void {
    this.setRecommendationForm.patchValue({ name });
    this.hasRecommendation.set(!!name);
  }

  private getFormattedDate(): string {
    const dateObject = new Date();
    const day = String(dateObject.getDate()).padStart(2, '0');
    const month = String(dateObject.getMonth() + 1).padStart(2, '0');
    const year = dateObject.getFullYear();
    return `${year}-${month}-${day}`;
  }
}
