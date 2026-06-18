import { readFileSync } from 'node:fs';
import { basename } from 'node:path';

const PGYER_API_URL = 'https://www.pgyer.com/apiv2/app/upload';

export interface PgyerUploadResponse {
  code: number;
  message: string;
  data?: {
    buildKey: string;
    buildShortCutUrl: string;
    buildQRCodeURL: string;
    appKey: string;
    appName?: string;
    appVersion?: string;
    appBuildVersion?: string;
  };
}

/**
 * Upload an APK or IPA file to Pgyer via API v2.
 */
export async function uploadToPgyer(
  filePath: string,
  apiKey: string,
  opts: { installType?: number; password?: string } = {},
): Promise<PgyerUploadResponse> {
  const installType = opts.installType ?? 2;
  const boundary = `----FormBoundary${Date.now()}`;
  const fileName = basename(filePath);
  const fileBuffer = readFileSync(filePath);

  // Build multipart body manually for maximum compatibility
  const parts: Buffer[] = [];

  parts.push(Buffer.from(`--${boundary}\r\n`));
  parts.push(Buffer.from(`Content-Disposition: form-data; name="_api_key"\r\n\r\n`));
  parts.push(Buffer.from(`${apiKey}\r\n`));

  parts.push(Buffer.from(`--${boundary}\r\n`));
  parts.push(Buffer.from(`Content-Disposition: form-data; name="installType"\r\n\r\n`));
  parts.push(Buffer.from(`${installType}\r\n`));

  if (opts.password) {
    parts.push(Buffer.from(`--${boundary}\r\n`));
    parts.push(Buffer.from(`Content-Disposition: form-data; name="password"\r\n\r\n`));
    parts.push(Buffer.from(`${opts.password}\r\n`));
  }

  parts.push(Buffer.from(`--${boundary}\r\n`));
  parts.push(Buffer.from(`Content-Disposition: form-data; name="file"; filename="${fileName}"\r\n`));
  parts.push(Buffer.from('Content-Type: application/octet-stream\r\n\r\n'));
  parts.push(fileBuffer);
  parts.push(Buffer.from(`\r\n--${boundary}--\r\n`));

  const body = Buffer.concat(parts);

  const response = await fetch(PGYER_API_URL, {
    method: 'POST',
    headers: {
      'Content-Type': `multipart/form-data; boundary=${boundary}`,
    },
    body,
  });

  const json = (await response.json()) as PgyerUploadResponse;

  if (json.code !== 0) {
    throw new Error(`Pgyer upload failed: ${json.message}`);
  }

  return json;
}

/**
 * Format upload result for console output.
 */
export function formatUploadResult(result: PgyerUploadResponse): string {
  const d = result.data;
  if (!d) return 'Upload succeeded but no data returned.';

  const lines = ['\n📦 Uploaded to Pgyer:'];
  if (d.appName && d.appVersion) {
    lines.push(`   App:     ${d.appName} ${d.appVersion} (build ${d.appBuildVersion ?? '?'})`);
  }
  lines.push(`   Short:   https://www.pgyer.com/${d.buildShortCutUrl}`);
  lines.push(`   QR:      https://www.pgyer.com/app/qrcode/${d.buildKey}`);
  return lines.join('\n');
}
