declare global {
  interface Window {
    __PROOFCART_ASSET_BASE__?: string;
  }
}

/**
 * Resolves static public asset URLs across all 3 run contexts:
 * 1. Vite dev server (http://127.0.0.1:5175/) -> "./images/..."
 * 2. Standalone dist/index.html (file://.../dist/index.html) -> "./images/..."
 * 3. Root H:\ProofCart\index.html (file://.../index.html) -> "./dist/images/..."
 */
export function resolveAssetUrl(pathFromPublicRoot: string): string {
  const clean = pathFromPublicRoot.replace(/^\/+/, '');
  const base =
    typeof window !== 'undefined' && window.__PROOFCART_ASSET_BASE__
      ? window.__PROOFCART_ASSET_BASE__
      : './';
  const normalizedBase = base.endsWith('/') ? base : `${base}/`;
  return `${normalizedBase}${clean}`;
}
