/** Scales an image down to `maxWidth` and re-encodes it as JPEG. */
export async function compressImage(
  file: File,
  maxWidth: number = 800,
  quality: number = 0.8
): Promise<File> {
  const image = await createImageBitmap(file);
  const scale = Math.min(maxWidth / image.width, 1);
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(image.width * scale);
  canvas.height = Math.round(image.height * scale);

  const context = canvas.getContext('2d');
  if (!context) throw new Error('Cannot get canvas context');
  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  image.close();

  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) =>
        blob
          ? resolve(new File([blob], file.name, { type: 'image/jpeg' }))
          : reject(new Error('Compression failed')),
      'image/jpeg',
      quality
    );
  });
}
