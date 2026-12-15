/**
 * Smart Asset Preloader: prefers WebP (when available) with transparent fallback to PNG,
 * caches loaded HTMLImageElements globally across scene transitions, and reports load progress.
 */

import { withBase } from './assetUrl';

const imageCache = new Map<string, HTMLImageElement>();
const pendingCache = new Map<string, Promise<HTMLImageElement | null>>();

let webpSupported: boolean | null = null;

function canUseWebp(): boolean {
  if (webpSupported !== null) return webpSupported;
  if (typeof document === 'undefined') return false;
  try {
    const c = document.createElement('canvas');
    c.width = 2;
    c.height = 2;
    webpSupported = c.toDataURL('image/webp').startsWith('data:image/webp');
  } catch {
    webpSupported = false;
  }
  return webpSupported;
}

function loadRawImage(url: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    if (typeof Image === 'undefined') {
      resolve(null);
      return;
    }
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = url;
  });
}

/**
 * Loads a scene or sprite image by canonical path (e.g. `/scenes/home_lv1.png`).
 * If `preferWebp` is true and the browser supports WebP, tries `.webp` first and falls back to `.png`.
 */
export function preloadImageAsset(
  canonicalPath: string,
  preferWebp = false
): Promise<HTMLImageElement | null> {
  const cached = imageCache.get(canonicalPath);
  if (cached && cached.complete && cached.naturalWidth > 0) {
    return Promise.resolve(cached);
  }
  const inflight = pendingCache.get(canonicalPath);
  if (inflight) return inflight;

  const task = (async () => {
    if (preferWebp && canUseWebp() && canonicalPath.endsWith('.png')) {
      const webpUrl = withBase(canonicalPath.replace(/\.png$/i, '.webp'));
      const webpImg = await loadRawImage(webpUrl);
      if (webpImg) {
        imageCache.set(canonicalPath, webpImg);
        pendingCache.delete(canonicalPath);
        return webpImg;
      }
    }
    const fallbackImg = await loadRawImage(withBase(canonicalPath));
    if (fallbackImg) {
      imageCache.set(canonicalPath, fallbackImg);
    }
    pendingCache.delete(canonicalPath);
    return fallbackImg;
  })();

  pendingCache.set(canonicalPath, task);
  return task;
}

export function getCachedImageAsset(canonicalPath: string): HTMLImageElement | undefined {
  return imageCache.get(canonicalPath);
}

export function getLoadedAssetCount(): number {
  return imageCache.size;
}
