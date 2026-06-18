import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { execa } from 'execa';
import { resolveFlutterCmd } from './flutter.js';
import type { ResolvedConfig } from '../types/config.js';

/**
 * Build iOS IPA.
 */
export async function buildIos(config: ResolvedConfig): Promise<{ artifactPath: string }> {
  const flutterCmd = await resolveFlutterCmd(config);
  const { env_file, ios_export_method } = config.env;

  const envPath = resolve(process.cwd(), env_file);
  if (!existsSync(envPath)) {
    throw new Error(`Env file not found: ${env_file}`);
  }

  const [cmd, ...rest] = [
    flutterCmd, 'build', 'ipa',
    '--dart-define-from-file', env_file,
    '--release',
    '--export-method', ios_export_method,
  ];

  await execa(cmd, rest, {
    stdio: 'pipe',
    reject: true,
    env: { ...process.env, FORCE_COLOR: '0' },
  });

  return { artifactPath: 'build/ios/ipa' };
}
