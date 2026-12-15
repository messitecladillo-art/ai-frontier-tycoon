/**
 * Resolves public/ asset paths so the game works identically at root `/`
 * and on subpath hosts like GitHub Pages (`/ai-frontier-tycoon/`).
 */
export function withBase(assetPath: string): string {
  if (!assetPath) return assetPath;
  if (/^(?:data:|blob:|https?:\/\/)/i.test(assetPath)) return assetPath;
  const rawBase =
    (typeof import.meta !== 'undefined' &&
      (import.meta as unknown as { env?: { BASE_URL?: string } }).env?.BASE_URL) ||
    './';
  const normalizedBase = rawBase.endsWith('/') ? rawBase : `${rawBase}/`;
  const clean = assetPath.replace(/^\/+/, '');
  return `${normalizedBase}${clean}`;
}

/**
 * Normalizes a persisted scene/asset URL back to canonical `/scenes/...` form
 * so exported save files stay portable across root and subpath deployments.
 */
export function canonicalizeAssetSrc(src: string): string {
  if (!src) return src;
  if (/^(?:data:|blob:|https?:\/\/)/i.test(src)) return src;
  const idx = src.indexOf('/scenes/');
  if (idx >= 0) return src.slice(idx);
  if (src.startsWith('scenes/')) return `/${src}`;
  return src;
}
