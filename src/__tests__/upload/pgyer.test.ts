import { describe, it, expect } from 'vitest';
import { formatUploadResult } from '../../upload/pgyer.js';

describe('formatUploadResult', () => {
  it('formats a complete success response', () => {
    const result = formatUploadResult({
      code: 0,
      message: 'OK',
      data: {
        buildKey: 'abc123',
        buildShortCutUrl: 'xxxx',
        buildQRCodeURL: 'https://www.pgyer.com/app/qrcode/abc123',
        appKey: 'com.example',
        appName: 'TestApp',
        appVersion: '1.0.0',
        appBuildVersion: '42',
      },
    });
    expect(result).toContain('Uploaded to Pgyer');
    expect(result).toContain('TestApp');
    expect(result).toContain('xxxx');
  });

  it('handles missing data gracefully', () => {
    const result = formatUploadResult({ code: 0, message: 'OK' });
    expect(result).toContain('no data returned');
  });
});
