/**
 * FEAT-022 (SPEC-022-04 R2, FEAT-022-Q09): a photo is reduced in the browser
 * before it leaves — a phone photo of a paper easily passes the API's 5 MB.
 */

/** Above this, the photo is redrawn smaller (the API refuses more than 5 MB). */
export const SHRINK_ABOVE_BYTES = 4 * 1024 * 1024;
/** The longest side after reduction: still sharp enough to read a paper. */
export const MAX_SIDE_PX = 2560;

/** The size a photo is redrawn at: never larger, the longest side at most `maxSide`. */
export function scaledSize(
  width: number,
  height: number,
  maxSide: number = MAX_SIDE_PX,
): { width: number; height: number } {
  const scale = Math.min(1, maxSide / Math.max(width, height, 1));
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  };
}

/**
 * The bytes to send: the file itself when small enough, else a JPEG redrawn
 * at `scaledSize`. A photo the browser cannot read (an iPhone HEIC, say)
 * leaves as it is: the API answers with its own message (413 or 415).
 */
export async function photoForUpload(file: Blob): Promise<Blob> {
  if (file.size <= SHRINK_ABOVE_BYTES) return file;
  try {
    const bitmap = await createImageBitmap(file);
    const size = scaledSize(bitmap.width, bitmap.height);
    const canvas = document.createElement('canvas');
    canvas.width = size.width;
    canvas.height = size.height;
    const context = canvas.getContext('2d');
    if (!context) return file;
    // JPEG has no transparency: a transparent logo gets white, not black.
    context.fillStyle = '#ffffff';
    context.fillRect(0, 0, size.width, size.height);
    context.drawImage(bitmap, 0, 0, size.width, size.height);
    bitmap.close();
    const reduced = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, 'image/jpeg', 0.85),
    );
    return reduced && reduced.size < file.size ? reduced : file;
  } catch {
    return file;
  }
}

/**
 * FEAT-038 (F-75): the photos Next's image optimiser may resize — the API's own files and the
 * demo's free photos, the same list as `images.remotePatterns` in `next.config.mjs`. Anything else
 * stays a plain `<img>`: an address the optimiser refuses would break the page.
 */
export function canResizePhoto(url: string, apiBaseUrl: string): boolean {
  let photo: URL;
  let api: URL;
  try {
    photo = new URL(url);
    api = new URL(apiBaseUrl);
  } catch {
    return false;
  }
  if (photo.protocol === 'https:' && photo.hostname === 'pd.w.org') return true;
  return (
    photo.protocol === api.protocol &&
    photo.hostname === api.hostname &&
    photo.pathname.startsWith('/v1/files/')
  );
}
