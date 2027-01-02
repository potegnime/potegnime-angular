import { Component, inject, linkedSignal } from '@angular/core';

import { AmbientService } from '@shared/services/ambient/ambient.service';
import { tmdbImage } from '@shared/helpers/tmdb-image';

@Component({
  selector: 'app-ambient',
  template: `
    @for (layer of layers(); track layer) {
      <!-- Fades in only once the picture is here, otherwise it would show up in the middle of the fade -->
      <img
        #img
        (load)="img.dataset['ready'] = ''"
        [src]="image(layer, 'w92')"
        alt=""
        class="absolute inset-0 size-full scale-125 object-cover opacity-0 blur-3xl brightness-60 saturate-150 transition-opacity duration-1000 ease-out motion-reduce:transition-none"
        [class]="layer === ambient.poster() ? 'data-ready:opacity-75' : ''"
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

  // The previous poster stays in the DOM long enough to fade out while the new one fades in.
  // It also keeps its place: an element that moves loses its transition and would disappear at once.
  protected readonly layers = linkedSignal<string | null, string[]>({
    source: this.ambient.poster,
    computation: (poster, previous) => {
      const layers = previous?.value ?? [];
      if (!poster || layers.includes(poster)) return layers;
      if (layers.length < 2) return [...layers, poster];
      const unused = layers.findIndex((layer) => layer !== previous?.source);
      return layers.with(unused, poster);
    }
  });
}
