/**
 * Browser-tab and home-screen icons built from `djafat/icon.png` (FEAT-025,
 * SPEC-025-02 R10). The file is 1254 px and 1.18 MB: the links point at
 * Next.js's image optimiser, which sends the same drawing at 48 or 256 px.
 * No reduced copy is ever stored in the repository.
 */

/** The URL of `src` resized by the Next.js image optimiser. */
export function optimizedImageUrl(src: string, width: number, quality = 75): string {
  return `/_next/image?url=${encodeURIComponent(src)}&w=${width}&q=${quality}`;
}

export interface BrandIconLink {
  url: string;
  sizes: string;
}

export interface BrandIcons {
  icon: BrandIconLink[];
  apple: BrandIconLink[];
}

/** `metadata.icons` of a Next.js layout, from the application's import of `djafat/icon.png`. */
export function brandIcons(icon: { readonly src: string } | string): BrandIcons {
  const src = typeof icon === 'string' ? icon : icon.src;
  return {
    icon: [{ url: optimizedImageUrl(src, 48), sizes: '48x48' }],
    apple: [{ url: optimizedImageUrl(src, 256), sizes: '256x256' }],
  };
}
