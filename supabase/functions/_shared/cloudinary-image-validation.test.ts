import { describe, expect, it } from 'vitest';
import { MAX_IMAGE_SIZE_BYTES, validateImageDataUrl } from './cloudinary-image-validation';

const VALID_PNG =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';

describe('Cloudinary upload payload validation', () => {
  it('accepts an allowed image with matching content within five megabytes', () => {
    expect(validateImageDataUrl(VALID_PNG)).toMatchObject({ ok: true, mimeType: 'image/png' });
  });

  it('rejects unsupported types and content that does not match its image type', () => {
    expect(validateImageDataUrl('data:image/svg+xml;base64,PHN2Zz4=')).toEqual({ ok: false, reason: 'type' });
    expect(validateImageDataUrl('data:image/png;base64,SGVsbG8=')).toEqual({ ok: false, reason: 'data' });
  });

  it('rejects payloads larger than five megabytes', () => {
    const encodedLength = Math.ceil((MAX_IMAGE_SIZE_BYTES + 1) / 3) * 4;
    const signature = 'iVBORw0KGgo';
    const payload = signature + 'A'.repeat(encodedLength - signature.length);
    expect(validateImageDataUrl(`data:image/png;base64,${payload}`)).toEqual({ ok: false, reason: 'size' });
  });
});