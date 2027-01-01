import { Injectable, signal } from '@angular/core';

/**
 * Drives the "ambilight" behind the page: whichever poster the user is looking at
 * lights the top of the screen with its own colours.
 */
@Injectable({ providedIn: 'root' })
export class AmbientService {
  private readonly posterSignal = signal<string | null>(null);
  private timer: ReturnType<typeof setTimeout> | undefined;

  public readonly poster = this.posterSignal.asReadonly();

  /** @param delay keeps the light calm while the pointer only passes over posters */
  public show(imageUrl: string | null | undefined, delay: number = 0): void {
    clearTimeout(this.timer);
    if (!imageUrl) return;
    this.timer = setTimeout(() => this.posterSignal.set(imageUrl), delay);
  }

  public cancel(): void {
    clearTimeout(this.timer);
  }

  public clear(): void {
    clearTimeout(this.timer);
    this.posterSignal.set(null);
  }
}
