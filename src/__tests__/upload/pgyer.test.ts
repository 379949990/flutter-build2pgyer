import { describe, it, expect } from 'vitest';
import { formatUploadResult } from '../../upload/pgyer.js';

describe('formatUploadResult', () => {
  it('shows short URL and dashboard link', () => {
    const result = formatUploadResult({
      code: 0, message: 'OK',
      data: {
        buildKey: 'abc123', buildShortCutUrl: 'myshort',
        buildQRCodeURL: 'https://www.pgyer.com/app/qrcode/abc123',
        appKey: 'com.example', appName: 'Test',
      },
    });
    expect(result).toContain('myshort');
    expect(result).toContain('Dashboard');
  });

  it('falls back to buildKey when short URL missing', () => {
    const result = formatUploadResult({
      code: 0, message: 'OK',
      data: { buildKey: 'abc123', buildQRCodeURL: '...', appKey: 'x' },
    });
    expect(result).toContain('abc123');
  });

  it('handles missing data gracefully', () => {
    const result = formatUploadResult({ code: 0, message: 'OK' });
    expect(result).toContain('no data returned');
  });
});
