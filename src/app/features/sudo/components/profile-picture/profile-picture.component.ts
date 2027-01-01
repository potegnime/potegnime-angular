import {
  Component,
  DestroyRef,
  ElementRef,
  computed,
  inject,
  signal,
  viewChild
} from '@angular/core';
import { finalize, firstValueFrom, switchMap } from 'rxjs';

import { ApplicationDataService } from '@core/services/application-data/application-data.service';
import { TokenService } from '@core/services/token/token.service';
import { ToastService } from '@core/services/toast/toast.service';
import { UserService } from '@features/user/services/user/user.service';
import { APP_CONSTANTS } from '@constants/constants';
import { IconComponent } from '@shared/components/icon/icon.component';
import {
  Crop,
  MAX_ZOOM,
  centerCrop,
  cropImage,
  getZoom,
  moveCrop,
  zoomCrop
} from '@shared/helpers/crop-image';
import { ButtonDirective } from '@shared/ui/button.directive';

interface Point {
  x: number;
  y: number;
}

/** Profile picture of the logged in user. A click opens a dialog to change, move and zoom it. */
@Component({
  selector: 'app-profile-picture',
  templateUrl: './profile-picture.component.html',
  imports: [IconComponent, ButtonDirective]
})
export class ProfilePictureComponent {
  private readonly applicationDataService = inject(ApplicationDataService);
  private readonly tokenService = inject(TokenService);
  private readonly toastService = inject(ToastService);
  private readonly userService = inject(UserService);

  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');
  private readonly pointers = new Map<number, Point>();
  /** Changes with every new picture and on close, so that a late one is ignored */
  private loadId = 0;

  protected readonly maxZoom = MAX_ZOOM;
  protected readonly user = this.applicationDataService.user;
  protected readonly pictureUrl = computed(() => {
    const user = this.user();
    return user?.hasPfp
      ? this.userService.buildPfpUrl(user.username)
      : APP_CONSTANTS.DEFAULT_PFP_PATH;
  });

  protected readonly source = signal<{ image: ImageBitmap; url: string } | null>(null);
  private readonly crop = signal<Crop>({ left: 0, top: 0, size: 1 });
  protected readonly error = signal('');
  protected readonly saving = signal(false);

  protected readonly zoom = computed(() => {
    const source = this.source();
    return source ? getZoom(source.image, this.crop()) : 1;
  });
  protected readonly imageStyle = computed(() => {
    const image = this.source()!.image;
    const { left, top, size } = this.crop();
    const percent = (pixels: number) => `${(pixels / size) * 100}%`;
    return {
      left: percent(-left),
      top: percent(-top),
      width: percent(image.width),
      height: percent(image.height)
    };
  });

  constructor() {
    inject(DestroyRef).onDestroy(() => this.onClosed());
  }

  protected async onOpen(fileInput: HTMLInputElement): Promise<void> {
    if (!this.user()?.hasPfp) {
      fileInput.click();
      return;
    }
    this.dialog().nativeElement.showModal();
    await this.load(
      () => firstValueFrom(this.userService.getOwnPfp()),
      'Trenutne slike ni mogoče naložiti, izberite drugo.'
    );
  }

  protected async onFilePicked(input: HTMLInputElement): Promise<void> {
    const file = input.files?.[0];
    input.value = ''; // the same file can be picked again
    if (!file) return;

    const dialog = this.dialog().nativeElement;
    if (!dialog.open) dialog.showModal();
    await this.load(() => Promise.resolve(file), 'Te slike ni mogoče odpreti, izberite drugo.');
  }

  protected onPointerDown(event: PointerEvent, stage: HTMLElement): void {
    if (!this.source() || event.button !== 0) return;
    stage.setPointerCapture(event.pointerId);
    this.pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
  }

  /** One pointer moves the picture, two also zoom it */
  protected onPointerMove(event: PointerEvent, stage: HTMLElement): void {
    if (!this.pointers.has(event.pointerId)) return;
    const before = this.measurePointers();
    this.pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    const after = this.measurePointers();

    const scale = this.crop().size / stage.clientWidth;
    this.move((before.x - after.x) * scale, (before.y - after.y) * scale);
    if (before.spread > 0) this.zoomTo((this.zoom() * after.spread) / before.spread);
  }

  protected onPointerUp(event: PointerEvent): void {
    this.pointers.delete(event.pointerId);
  }

  protected onWheel(event: WheelEvent): void {
    event.preventDefault();
    this.zoomTo(this.zoom() * Math.exp(-event.deltaY * 0.002));
  }

  protected onZoom(event: Event): void {
    this.zoomTo((event.target as HTMLInputElement).valueAsNumber);
  }

  protected onKeydown(event: KeyboardEvent): void {
    const step = this.crop().size * 0.05;
    const moves: Record<string, [number, number]> = {
      ArrowLeft: [step, 0],
      ArrowRight: [-step, 0],
      ArrowUp: [0, step],
      ArrowDown: [0, -step]
    };
    const move = moves[event.key];
    if (!move) return;
    event.preventDefault();
    this.move(...move);
  }

  protected async onSave(): Promise<void> {
    const source = this.source();
    if (!source || this.saving()) return;
    this.error.set('');
    this.saving.set(true);
    try {
      this.upload(await cropImage(source.image, this.crop()), 'Profilna slika shranjena');
    } catch {
      this.saving.set(false);
      this.error.set('Slike ni bilo mogoče shraniti.');
    }
  }

  protected onRemove(): void {
    if (this.saving()) return;
    this.error.set('');
    this.saving.set(true);
    this.upload(null, 'Profilna slika odstranjena');
  }

  protected onClosed(): void {
    this.loadId++;
    this.pointers.clear();
    this.error.set('');
    this.setSource(null);
  }

  private upload(profilePicFile: File | null, message: string): void {
    this.userService
      .setPfp({ profilePicFile })
      .pipe(
        switchMap(({ accessToken }) => {
          this.tokenService.setToken(accessToken);
          return this.applicationDataService.fetchApplicationData();
        }),
        finalize(() => this.saving.set(false))
      )
      .subscribe({
        next: () => {
          this.dialog().nativeElement.close();
          this.toastService.showSuccess(message);
        },
        error: () => this.error.set('Slike ni bilo mogoče shraniti.')
      });
  }

  private async load(getFile: () => Promise<Blob>, errorMessage: string): Promise<void> {
    const loadId = ++this.loadId;
    this.error.set('');
    try {
      const file = await getFile();
      const image = await createImageBitmap(file);
      if (loadId !== this.loadId) {
        image.close();
        return;
      }
      this.crop.set(centerCrop(image));
      this.setSource({ image, url: URL.createObjectURL(file) });
    } catch {
      if (loadId === this.loadId) this.error.set(errorMessage);
    }
  }

  private setSource(source: { image: ImageBitmap; url: string } | null): void {
    const previous = this.source();
    this.source.set(source);
    if (!previous) return;
    URL.revokeObjectURL(previous.url);
    previous.image.close();
  }

  private move(x: number, y: number): void {
    const source = this.source();
    if (source) this.crop.update((crop) => moveCrop(source.image, crop, x, y));
  }

  private zoomTo(zoom: number): void {
    const source = this.source();
    if (source) this.crop.update((crop) => zoomCrop(source.image, crop, zoom));
  }

  /** Middle of all pointers and the distance between the first two */
  private measurePointers(): Point & { spread: number } {
    const points = [...this.pointers.values()];
    const [first, second] = points;
    return {
      x: points.reduce((sum, { x }) => sum + x, 0) / points.length,
      y: points.reduce((sum, { y }) => sum + y, 0) / points.length,
      spread: second ? Math.hypot(first.x - second.x, first.y - second.y) : 0
    };
  }
}
