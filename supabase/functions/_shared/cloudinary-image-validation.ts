export const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif']);

export type ImageDataUrlValidation =
  | { ok: true; mimeType: string; byteLength: number }
  | { ok: false; reason: 'type' | 'size' | 'data' };

export function validateImageDataUrl(value: unknown): ImageDataUrlValidation {
  if (typeof value !== 'string') return { ok: false, reason: 'data' };

  const match = /^data:(image\/[a-z0-9.+-]+);base64,([A-Za-z0-9+/]*={0,2})$/i.exec(value);
  if (!match) return { ok: false, reason: 'data' };

  const mimeType = match[1].toLowerCase();
  const base64 = match[2];
  if (!ALLOWED_IMAGE_TYPES.has(mimeType)) return { ok: false, reason: 'type' };
  if (!base64 || base64.length % 4 !== 0 || !/^[A-Za-z0-9+/]*={0,2}$/.test(base64)) {
    return { ok: false, reason: 'data' };
  }

  const padding = base64.endsWith('==') ? 2 : base64.endsWith('=') ? 1 : 0;
  const byteLength = (base64.length / 4) * 3 - padding;
  if (byteLength > MAX_IMAGE_SIZE_BYTES) return { ok: false, reason: 'size' };
  if (byteLength === 0) return { ok: false, reason: 'data' };

  let sample: Uint8Array;
  try {
    sample = Uint8Array.from(atob(base64.slice(0, Math.min(24, base64.length))), (char) => char.charCodeAt(0));
  } catch {
    return { ok: false, reason: 'data' };
  }

  const startsWith = (...bytes: number[]) => bytes.every((byte, index) => sample[index] === byte);
  const isPng = mimeType === 'image/png' && startsWith(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a);
  const isJpeg = mimeType === 'image/jpeg' && startsWith(0xff, 0xd8, 0xff);
  const isGif = mimeType === 'image/gif' &&
    (startsWith(0x47, 0x49, 0x46, 0x38, 0x37, 0x61) || startsWith(0x47, 0x49, 0x46, 0x38, 0x39, 0x61));
  const isWebp = mimeType === 'image/webp' && startsWith(0x52, 0x49, 0x46, 0x46) &&
    sample[8] === 0x57 && sample[9] === 0x45 && sample[10] === 0x42 && sample[11] === 0x50;

  if (!isPng && !isJpeg && !isGif && !isWebp) return { ok: false, reason: 'data' };
  return { ok: true, mimeType, byteLength };
}