/** Longest edge of the image we send to a model. Never upscales. */
export const MAX_EDGE = 768;

export class ImageError extends Error {}

const UNREADABLE =
  "We couldn't read that photo. Try a JPEG or PNG, take a new picture, or use the Describe tab instead.";

async function decode(file: Blob): Promise<{ source: CanvasImageSource; width: number; height: number; release: () => void }> {
  try {
    const bmp = await createImageBitmap(file);
    return { source: bmp, width: bmp.width, height: bmp.height, release: () => bmp.close() };
  } catch {
    // Older browsers: fall back to an <img>. The temporary object URL is always revoked.
    const url = URL.createObjectURL(file);
    try {
      const img = new Image();
      img.decoding = 'async';
      img.src = url;
      await img.decode();
      return { source: img, width: img.naturalWidth, height: img.naturalHeight, release: () => undefined };
    } finally {
      URL.revokeObjectURL(url);
    }
  }
}

/**
 * Decode locally and return a JPEG data URL whose longest edge is at most MAX_EDGE.
 * Aspect ratio is preserved. Throws ImageError (user-presentable message) on any failure.
 * The image stays in memory only.
 */
export async function resizeImage(file: Blob): Promise<string> {
  if (!file.type.startsWith('image/')) throw new ImageError(UNREADABLE);
  let decoded: Awaited<ReturnType<typeof decode>>;
  try {
    decoded = await decode(file);
  } catch {
    throw new ImageError(UNREADABLE);
  }
  try {
    const { source, width, height } = decoded;
    if (!width || !height) throw new ImageError(UNREADABLE);
    const scale = Math.min(1, MAX_EDGE / Math.max(width, height));
    const w = Math.max(1, Math.round(width * scale));
    const h = Math.max(1, Math.round(height * scale));
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new ImageError(UNREADABLE);
    ctx.fillStyle = '#fff'; // JPEG has no alpha
    ctx.fillRect(0, 0, w, h);
    ctx.drawImage(source, 0, 0, w, h);
    const url = canvas.toDataURL('image/jpeg', 0.85);
    if (!url.startsWith('data:image/jpeg;base64,') || url.length < 40) throw new ImageError(UNREADABLE);
    return url;
  } catch (e) {
    throw e instanceof ImageError ? e : new ImageError(UNREADABLE);
  } finally {
    decoded.release();
  }
}
