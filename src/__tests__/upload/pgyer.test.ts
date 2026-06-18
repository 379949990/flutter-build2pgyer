import { describe, it, expect } from 'vitest';
import { formatUploadResult } from '../../upload/pgyer.js';

describe('formatUploadResult', () => {
  it('formats a complete success response with short URL', () => {
    const result = formatUploadResult({
      code: 0,
      message: 'OK',
      data: {
        buildKey: 'abc123',
        buildShortCutUrl: 'myshort',
        buildQRCodeURL: 'https://www.pgyer.com/app/qrcode/abc123',
        appKey: 'com.example',
        appName: 'TestApp',
        appVersion: '1.0.0',
        appBuildVersion: '42',
      },
    });
    expect(result).toContain('TestApp');
    expect(result).toContain('myshort');
    expect(result).toContain('QR');
  });

  it('falls back to buildKey when short URL missing', () => {
    const result = formatUploadResult({
      code: 0,
      message: 'OK',
      data: {
        buildKey: 'abc123',
        buildShortCutUrl: undefined,
        buildQRCodeURL: 'https://www.pgyer.com/app/qrcode/abc123',
        appKey: 'com.example',
      },
    });
    expect(result).toContain('abc123');
  });

  it('handles missing data gracefully', () => {
    const result = formatUploadResult({ code: 0, message: 'OK' });
    expect(result).toContain('no data returned');
  });
});
