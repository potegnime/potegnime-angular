import { Component, inject, linkedSignal } from '@angular/core';

import { AmbientService } from '@shared/services/ambient/ambient.service';
import { tmdbImage } from '@shared/helpers/tmdb-image';

@Component({
  selector: 'app-ambient',
  template: `
    @for (layer of layers(); track layer) {
      <img
        [src]="image(layer, 'w92')"
        alt=""
        class="absolute inset-0 size-full scale-125 object-cover blur-3xl brightness-60 saturate-150 transition-opacity duration-1000 ease-out motion-reduce:transition-none starting:opacity-0"
        [class]="layer === ambient.poster() ? 'opacity-75' : 'opacity-0'"
      />
    }
  `,
  host: {
    class:
      'pointer-events-none absolute inset-x-0 top-0 -z-10 block h-[46rem] overflow-hidden mask-b-from-10% mask-b-to-100%',
    'aria-hidden': 'true'
  }
})
export class AmbientComponent {
  protected readonly ambient = inject(AmbientService);
  protected readonly image = tmdbImage;

  // The previous poster stays in the DOM long enough to fade out under the new one
  protected readonly layers = linkedSignal<string | null, string[]>({
    source: this.ambient.poster,
    computation: (poster, previous) => {
      const last = previous?.source;
      return [...new Set([last, poster])].filter((layer): layer is string => !!layer);
    }
  });
}
