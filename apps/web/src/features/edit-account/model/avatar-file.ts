const ACCEPTED = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_FILE_BYTES = 8_000_000;
const MAX_DATA_URL = 120_000;

export async function avatarDataUrl(file: File): Promise<string> {
  if (!ACCEPTED.has(file.type)) {
    throw new Error('Use a JPEG, PNG, or WebP image.');
  }

  if (file.size > MAX_FILE_BYTES) {
    throw new Error('Choose an image under 8 MB.');
  }

  const bitmap = await createImageBitmap(file, {
    imageOrientation: 'from-image',
  });

  try {
    const size = 256;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const context = canvas.getContext('2d');

    if (!context) {
      throw new Error('Could not read that image.');
    }

    const scale = Math.max(size / bitmap.width, size / bitmap.height);
    const width = bitmap.width * scale;
    const height = bitmap.height * scale;
    context.drawImage(
      bitmap,
      (size - width) / 2,
      (size - height) / 2,
      width,
      height,
    );
    const url = canvas.toDataURL('image/jpeg', 0.82);

    if (url.length > MAX_DATA_URL) {
      throw new Error('That image is still too large. Try a smaller one.');
    }

    return url;
  } finally {
    bitmap.close();
  }
}
