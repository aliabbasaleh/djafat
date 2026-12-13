import { describe, expect, it } from 'vitest';
import { MAX_SIDE_PX, canResizePhoto, photoForUpload, scaledSize } from './photo';

// FEAT-022 — SPEC-022-04 R2, FEAT-022-Q09 (review of part 3, #7).

describe('photoForUpload — reduced in the browser before it leaves', () => {
  it('the longest side comes down to 2 560 px, the proportions kept; a small photo is never enlarged', () => {
    expect(scaledSize(4032, 3024)).toEqual({ width: MAX_SIDE_PX, height: 1920 });
    expect(scaledSize(3024, 4032)).toEqual({ width: 1920, height: MAX_SIDE_PX });
    expect(scaledSize(800, 600)).toEqual({ width: 800, height: 600 });
  });

  it('a photo under 4 MB leaves as it is', async () => {
    const small = new Blob([new Uint8Array(1024)], { type: 'image/jpeg' });
    expect(await photoForUpload(small)).toBe(small);
  });
});

describe('canResizePhoto (FEAT-038)', () => {
  const API = 'https://api.djafat.com/v1';
  it('SPEC-038-04-SC04 — only the API files and the demo photos go through the optimiser', () => {
    expect(canResizePhoto('https://api.djafat.com/v1/files/public-abc.jpg', API)).toBe(true);
    expect(canResizePhoto('https://pd.w.org/2026/10/x-768x576.jpg', API)).toBe(true);
    // Local development: another port of the same host still counts (no port pinned).
    expect(canResizePhoto('http://localhost:3311/v1/files/p.jpg', 'http://localhost:3001/v1')).toBe(
      true,
    );
    // Anything else stays a plain <img>: the optimiser would refuse it and break the page.
    expect(canResizePhoto('https://api.djafat.com/v1/restaurants/me', API)).toBe(false);
    expect(canResizePhoto('https://example.com/photo.jpg', API)).toBe(false);
    expect(canResizePhoto('http://api.djafat.com/v1/files/p.jpg', API)).toBe(false);
    expect(canResizePhoto('blob:https://restaurant.djafat.com/1234', API)).toBe(false);
    expect(canResizePhoto('not a url', API)).toBe(false);
  });
});
