import { MAX_ZOOM, centerCrop, getZoom, moveCrop, zoomCrop } from './crop-image';

describe('crop-image', () => {
  const image = { width: 1000, height: 600 };

  it('should start with the biggest square in the middle', () => {
    expect(centerCrop(image)).toEqual({ left: 200, top: 0, size: 600 });
  });

  it('should not move over the edge', () => {
    const crop = centerCrop(image);
    expect(moveCrop(image, crop, -900, -50)).toEqual({ left: 0, top: 0, size: 600 });
    expect(moveCrop(image, crop, 900, 50)).toEqual({ left: 400, top: 0, size: 600 });
  });

  it('should zoom around the middle', () => {
    const crop = zoomCrop(image, centerCrop(image), 2);
    expect(crop).toEqual({ left: 350, top: 150, size: 300 });
    expect(getZoom(image, crop)).toBe(2);
  });

  it('should stay inside the image when zooming out in a corner', () => {
    const corner = moveCrop(image, zoomCrop(image, centerCrop(image), 3), 900, 900);
    expect(zoomCrop(image, corner, 1)).toEqual({ left: 400, top: 0, size: 600 });
  });

  it('should limit the zoom', () => {
    expect(getZoom(image, zoomCrop(image, centerCrop(image), 50))).toBe(MAX_ZOOM);
    expect(getZoom(image, zoomCrop(image, centerCrop(image), 0.1))).toBe(1);
  });
});
