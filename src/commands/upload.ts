import { existsSync } from 'node:fs';
import { loadConfig } from '../config/loader.js';
import { uploadToPgyer, formatUploadResult } from '../upload/pgyer.js';
import type { BuildOptions } from '../types/config.js';

/**
 * Manual upload subcommand: build2pgyer upload <file>
 */
export async function runUpload(file: string): Promise<void> {
  if (!existsSync(file)) {
    console.error(`File not found: ${file}`);
    process.exit(1);
  }

  const ext = file.toLowerCase();
  if (!ext.endsWith('.apk') && !ext.endsWith('.ipa')) {
    console.error('Only .apk and .ipa files are supported for Pgyer upload.');
    process.exit(1);
  }

  // Load config to get pgyer credentials
  const dummyOptions: BuildOptions = {
    flavor: 'dev',
    target: 'all',
    upload: false,
    splitPerAbi: false,
    clean: false,
    verbose: false,
    json: false, yes: false,
  };
  const config = loadConfig(dummyOptions);

  const apiKey = config.pgyer.api_key;
  if (!apiKey) {
    console.error('Pgyer API key not set. Set PGYER_API_KEY env var or configure pgyer.api_key in build2pgyer.json');
    process.exit(5);
  }

  console.log(`📤 Uploading ${file} to Pgyer...`);
  try {
    const result = await uploadToPgyer(file, apiKey, {
      installType: config.pgyer.install_type,
      password: config.pgyer.password || undefined,
    });
    console.log(formatUploadResult(result, file));
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error(`Upload failed: ${msg}`);
    process.exit(5);
  }
}
