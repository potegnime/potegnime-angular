import { Component, ElementRef, computed, inject, input, signal, viewChild } from '@angular/core';
import { DomSanitizer } from '@angular/platform-browser';

import { IconComponent } from '@shared/components/icon/icon.component';
import { fadeOutDialog } from '@shared/helpers/fade-out-dialog';
import { tmdbImage } from '@shared/helpers/tmdb-image';

/** Picture with a play button that opens the trailer in a popup. Nothing is loaded from YouTube before that. */
@Component({
  selector: 'app-trailer',
  imports: [IconComponent],
  template: `
    <button
      type="button"
      class="group/trailer relative block aspect-video w-full overflow-hidden rounded-xl bg-raised shadow-lg ring-1 shadow-black/30 ring-white/10"
      [attr.aria-label]="'Predvajaj napovednik: ' + heading()"
      (click)="open()"
    >
      @if (backdrop(); as path) {
        <img
          [src]="image(path, 'w780')"
          alt=""
          width="780"
          height="439"
          class="size-full object-cover transition duration-500 ease-out group-hover/trailer:scale-105 motion-reduce:transform-none"
        />
      }
      <span class="absolute inset-0 bg-linear-to-t from-black/70 to-transparent to-60%"></span>
      <span
        class="absolute top-1/2 left-1/2 grid size-14 -translate-1/2 place-items-center rounded-full bg-black/65 text-white transition-colors duration-200 group-hover/trailer:bg-black/85"
      >
        <app-icon name="play" class="size-6" />
      </span>
      <span class="absolute bottom-3 left-4 text-sm font-medium text-white">Napovednik</span>
    </button>

    <dialog
      #dialog
      class="ui-dialog m-auto w-[min(72rem,calc(100vw-2rem),calc((100dvh-7rem)*16/9))] max-w-none overflow-hidden rounded-2xl border-0 bg-black p-0 text-ink shadow-2xl shadow-black/60"
      [attr.aria-label]="'Napovednik: ' + heading()"
      (cancel)="onCancel($event)"
      (close)="playing.set(false)"
      (click)="onClick($event)"
    >
      <div class="flex items-center gap-4 py-2 pr-2 pl-5">
        <p class="mr-auto truncate font-medium">{{ heading() }}</p>
        <a
          [href]="url()"
          target="_blank"
          rel="noopener"
          class="shrink-0 text-sm text-soft underline decoration-white/30 underline-offset-4 transition-colors hover:decoration-white"
          >Odpri na YouTubu</a
        >
        <button
          type="button"
          aria-label="Zapri"
          class="grid size-10 shrink-0 place-items-center rounded-full text-faint transition-colors hover:bg-white/8"
          (click)="close()"
        >
          <app-icon name="x" />
        </button>
      </div>
      <div class="aspect-video">
        @if (playing()) {
          <!-- YouTube refuses to play without the referrer -->
          <iframe
            [src]="player()"
            [title]="'Napovednik: ' + heading()"
            allow="autoplay; encrypted-media; fullscreen; picture-in-picture"
            referrerpolicy="strict-origin-when-cross-origin"
            class="size-full"
          ></iframe>
        }
      </div>
    </dialog>
  `
})
export class TrailerComponent {
  private readonly sanitizer = inject(DomSanitizer);
  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');

  /** https://www.youtube.com/watch?v=… */
  public readonly url = input.required<string>();
  public readonly heading = input.required<string>();
  public readonly backdrop = input<string | null>(null);

  protected readonly image = tmdbImage;
  /** The player exists only while the popup is open, so closing it also stops the video */
  protected readonly playing = signal(false);
  protected readonly player = computed(() => {
    const id = encodeURIComponent(new URL(this.url()).searchParams.get('v') ?? '');
    // Safe: the address is fixed, only the encoded id of the video is added
    return this.sanitizer.bypassSecurityTrustResourceUrl(
      `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0`
    );
  });

  public open(): void {
    const dialog = this.dialog().nativeElement;
    if (dialog.open) return;
    delete dialog.dataset['closing'];
    this.playing.set(true);
    dialog.showModal();
  }

  protected async close(): Promise<void> {
    const dialog = this.dialog().nativeElement;
    await fadeOutDialog(dialog);
    dialog.close();
  }

  /** Esc and the back gesture would close the dialog without the animation */
  protected onCancel(event: Event): void {
    event.preventDefault();
    this.close();
  }

  /** The content covers the whole dialog, so only a click next to it has the dialog as its target */
  protected onClick(event: Event): void {
    if (event.target === this.dialog().nativeElement) this.close();
  }
}
