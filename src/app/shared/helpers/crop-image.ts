export interface ImageSize {
  width: number;
  height: number;
}

/** Square part of an image, in image pixels */
export interface Crop {
  left: number;
  top: number;
  size: number;
}

export const MAX_ZOOM = 4;

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max);

/** The biggest square in the middle of the image */
export function centerCrop({ width, height }: ImageSize): Crop {
  const size = Math.min(width, height);
  return { left: (width - size) / 2, top: (height - size) / 2, size };
}

/** Moves the square, but never over the edge of the image */
export function moveCrop(image: ImageSize, crop: Crop, x: number, y: number): Crop {
  return {
    left: clamp(crop.left + x, 0, image.width - crop.size),
    top: clamp(crop.top + y, 0, image.height - crop.size),
    size: crop.size
  };
}

export function getZoom(image: ImageSize, crop: Crop): number {
  return Math.min(image.width, image.height) / crop.size;
}

/** Zooms around the middle of the square, 1 shows as much of the image as possible */
export function zoomCrop(image: ImageSize, crop: Crop, zoom: number): Crop {
  const size = Math.min(image.width, image.height) / clamp(zoom, 1, MAX_ZOOM);
  const shift = (crop.size - size) / 2;
  return moveCrop(image, { ...crop, size }, shift, shift);
}

/** Cuts the square out and saves it as a JPEG of at most `maxSize` pixels */
export function cropImage(image: ImageBitmap, crop: Crop, maxSize = 640): Promise<File> {
  const size = Math.round(Math.min(crop.size, maxSize));
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;

  const context = canvas.getContext('2d');
  if (!context) return Promise.reject(new Error('Cannot get canvas context'));
  // JPEG has no transparency, use the same colour as behind other pictures
  context.fillStyle = '#211f26';
  context.fillRect(0, 0, size, size);
  context.imageSmoothingQuality = 'high';
  context.drawImage(image, crop.left, crop.top, crop.size, crop.size, 0, 0, size, size);

  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) =>
        blob
          ? resolve(new File([blob], 'profile.jpg', { type: 'image/jpeg' }))
          : reject(new Error('Cropping failed')),
      'image/jpeg',
      0.9
    );
  });
}
