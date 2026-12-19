export interface PreparedProductImage {
  base64: string;
  mimeType: 'image/jpeg' | 'image/png' | 'image/webp';
  previewUrl: string;
  fileName: string;
  sizeKB: number;
}

const ALLOWED_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_INPUT_BYTES = 15 * 1024 * 1024; // 15 MB raw upload cap before resize
const MAX_EDGE_PX = 1024;
const JPEG_QUALITY = 0.82;
const MAX_BASE64_CHARS = 5_500_000; // safely below n8n 6 MB check

function readAsDataUrl(file: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Could not read the selected image file.'));
    reader.readAsDataURL(file);
  });
}

function loadHtmlImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('That file could not be decoded as a valid image.'));
    img.src = src;
  });
}

/**
 * Compresses and resizes a user-selected product photo in the browser so the
 * JSON payload stays fast and compact when POSTing to the n8n webhook.
 */
export async function prepareProductImage(file: File): Promise<PreparedProductImage> {
  const normalizedType = (file.type || '').toLowerCase();
  if (!ALLOWED_TYPES.has(normalizedType)) {
    throw new Error('Please upload a JPEG, PNG, or WebP product image.');
  }
  if (file.size > MAX_INPUT_BYTES) {
    throw new Error('Image is too large (max 15 MB before compression). Please choose a smaller photo.');
  }

  const rawDataUrl = await readAsDataUrl(file);
  const img = await loadHtmlImage(rawDataUrl);

  const longest = Math.max(img.naturalWidth || img.width, img.naturalHeight || img.height, 1);
  const scale = longest > MAX_EDGE_PX ? MAX_EDGE_PX / longest : 1;
  const targetW = Math.max(1, Math.round((img.naturalWidth || img.width) * scale));
  const targetH = Math.max(1, Math.round((img.naturalHeight || img.height) * scale));

  const canvas = document.createElement('canvas');
  canvas.width = targetW;
  canvas.height = targetH;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Your browser could not prepare the image canvas.');
  }

  // Fill white behind transparent PNG/WebP before encoding as JPEG
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, targetW, targetH);
  ctx.drawImage(img, 0, 0, targetW, targetH);

  let dataUrl = canvas.toDataURL('image/jpeg', JPEG_QUALITY);
  let base64 = dataUrl.replace(/^data:image\/jpeg;base64,/i, '');
  if (base64.length > MAX_BASE64_CHARS) {
    dataUrl = canvas.toDataURL('image/jpeg', 0.65);
    base64 = dataUrl.replace(/^data:image\/jpeg;base64,/i, '');
  }
  if (base64.length < 100 || base64.length > MAX_BASE64_CHARS) {
    throw new Error('Compressed image size is outside the supported range. Please try another photo.');
  }

  const sizeKB = Math.max(1, Math.round((base64.length * 3) / 4 / 1024));
  return {
    base64,
    mimeType: 'image/jpeg',
    previewUrl: dataUrl,
    fileName: file.name || 'product-image.jpg',
    sizeKB,
  };
}
