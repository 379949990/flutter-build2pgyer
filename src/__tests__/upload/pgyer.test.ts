import { describe, it, expect } from 'vitest';
import { formatUploadResult } from '../../upload/pgyer.js';

describe('formatUploadResult', () => {
  it('shows short URL and QR code', () => {
    const result = formatUploadResult({
      code: 0, message: 'OK',
      data: {
        buildKey: 'abc123', buildShortCutUrl: 'myshort',
        buildQRCodeURL: 'https://www.pgyer.com/app/qrcode/abc123',
        appKey: 'com.example',
      },
    }, 'app-release.apk');
    expect(result).toContain('app-release.apk');
    expect(result).toContain('myshort');
    expect(result).toContain('QR');
  });

  it('falls back to buildKey when short URL missing', () => {
    const result = formatUploadResult({
      code: 0, message: 'OK',
      data: { buildKey: 'abc123', buildQRCodeURL: 'https://...', appKey: 'x' },
    }, 'app-release.apk');
    expect(result).toContain('abc123');
  });

  it('handles missing data gracefully', () => {
    const result = formatUploadResult({ code: 0, message: 'OK' }, 'file.apk');
    expect(result).toContain('no data returned');
  });
});
