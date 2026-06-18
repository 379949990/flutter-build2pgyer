import type { BuildOptions } from '../types/config.js';

/**
 * Validate and normalize CLI arguments into typed BuildOptions.
 */
export function normalizeArgs(raw: Record<string, unknown>): BuildOptions {
  if (!raw.dev && !raw.prod) throw new Error('Flavor required: --dev or --prod');
  if (raw.dev && raw.prod) throw new Error('Cannot use both --dev and --prod');

  const flavor = raw.dev ? 'dev' : 'prod';

  let target = String(raw.target ?? 'all');
  if (target === 'aab') target = 'appbundle';
  if (target === 'ios') target = 'ipa';
  if (!['all', 'apk', 'appbundle', 'ipa'].includes(target)) {
    throw new Error(`Invalid target: ${target}. Use all, apk, appbundle (aab), ipa (ios)`);
  }

  return {
    flavor: flavor as 'dev' | 'prod',
    target: target as 'all' | 'apk' | 'appbundle' | 'ipa',
    upload: Boolean(raw.upload),
    splitPerAbi: Boolean(raw.splitPerAbi),
    clean: Boolean(raw.clean),
    verbose: Boolean(raw.verbose),
    json: Boolean(raw.json),
    yes: Boolean(raw.yes),
    configPath: raw.config as string | undefined,
  };
}
