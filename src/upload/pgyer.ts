import { readFileSync } from 'node:fs';
import { basename } from 'node:path';

const PGYER_API_URL = 'https://www.pgyer.com/apiv2/app/upload';

export interface PgyerUploadResponse {
  code: number;
  message: string;
  data?: {
    buildKey: string;
    buildShortCutUrl?: string;
    buildQRCodeURL: string;
    appKey: string;
    appName?: string;
    appVersion?: string;
    appBuildVersion?: string;
  };
}

export async function uploadToPgyer(
  filePath: string,
  apiKey: string,
  opts: {
    installType?: number;
    password?: string;
    updateDescription?: string;
    buildName?: string;
    channelShortcut?: string;
  } = {},
): Promise<PgyerUploadResponse> {
  const installType = opts.installType ?? 1;
  const boundary = `----FormBoundary${Date.now()}`;
  const fileName = basename(filePath);
  const fileBuffer = readFileSync(filePath);
  const parts: Buffer[] = [];

  const appendField = (name: string, value: string) => {
    parts.push(Buffer.from(`--${boundary}\r\n`));
    parts.push(Buffer.from(`Content-Disposition: form-data; name="${name}"\r\n\r\n`));
    parts.push(Buffer.from(`${value}\r\n`));
  };

  appendField('_api_key', apiKey);
  appendField('installType', String(installType));
  if (opts.password) appendField('password', opts.password);
  if (opts.updateDescription) appendField('buildUpdateDescription', opts.updateDescription);
  if (opts.buildName) appendField('buildName', opts.buildName);
  if (opts.channelShortcut) appendField('buildChannelShortcut', opts.channelShortcut);

  parts.push(Buffer.from(`--${boundary}\r\n`));
  parts.push(Buffer.from(`Content-Disposition: form-data; name="file"; filename="${fileName}"\r\n`));
  parts.push(Buffer.from('Content-Type: application/octet-stream\r\n\r\n'));
  parts.push(fileBuffer);
  parts.push(Buffer.from(`\r\n--${boundary}--\r\n`));

  const body = Buffer.concat(parts);
  const response = await fetch(PGYER_API_URL, {
    method: 'POST',
    headers: { 'Content-Type': `multipart/form-data; boundary=${boundary}` },
    body,
  });

  const json = (await response.json()) as PgyerUploadResponse;
  if (json.code !== 0) throw new Error(`Pgyer upload failed: ${json.message}`);
  return json;
}

export function formatUploadResult(result: PgyerUploadResponse): string {
  const d = result.data;
  if (!d) return 'Upload succeeded but no data returned.';

  const lines: string[] = [];
  lines.push('');
  lines.push('┌─────────────────────────────────────────┐');
  if (d.appName) {
    const name = `${d.appName} ${d.appVersion ?? ''} (build ${d.appBuildVersion ?? '?'})`;
    lines.push(`│  ${name.slice(0, 39).padEnd(39)} │`);
  }
  lines.push('├─────────────────────────────────────────┤');

  // Short URL — use buildShortCutUrl if defined, else buildKey fallback
  const shortCode = d.buildShortCutUrl || d.buildKey || '';
  lines.push(`│  Short  https://www.pgyer.com/${shortCode.padEnd(12)} │`.slice(0, 42) + '│');

  if (d.buildQRCodeURL) {
    const qr = d.buildQRCodeURL.length > 35 ? d.buildQRCodeURL.slice(0, 32) + '...' : d.buildQRCodeURL;
    lines.push(`│  QR     ${qr.padEnd(31)}│`);
  }
  lines.push('└─────────────────────────────────────────┘');
  return lines.join('\n');
}
