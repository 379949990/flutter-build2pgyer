import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { execa } from 'execa';
import { resolveFlutterCmd } from './flutter.js';
import type { ResolvedConfig } from '../types/config.js';

/**
 * Build Android APK or App Bundle.
 */
export async function buildAndroid(
  config: ResolvedConfig,
  target: 'apk' | 'appbundle',
  splitAbi: boolean,
): Promise<{ artifactPath: string }> {
  const flutterCmd = await resolveFlutterCmd(config);
  const { env_file } = config.env;

  const envPath = resolve(process.cwd(), env_file);
  if (!existsSync(envPath)) {
    throw new Error(`Env file not found: ${env_file}`);
  }

  const [cmd, ...rest] = [
    flutterCmd, 'build', target,
    '--dart-define-from-file', env_file,
    '--release',
  ];

  if (target === 'apk' && splitAbi) {
    rest.push('--split-per-abi');
  }

  await execa(cmd, rest, {
    stdio: 'pipe',
    reject: true,
    env: { ...process.env, FORCE_COLOR: '0' },
  });

  const outputDir = target === 'apk'
    ? 'build/app/outputs/flutter-apk'
    : 'build/app/outputs/bundle/release';

  return { artifactPath: outputDir };
}
