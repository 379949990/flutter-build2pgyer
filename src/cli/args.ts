import type { BuildOptions } from '../types/config.js';

/**
 * Validate and normalize CLI arguments into typed BuildOptions.
 * Called after commander parses raw args.
 */
export function normalizeArgs(raw: {
  dev?: boolean;
  prod?: boolean;
  target?: string;
  upload?: boolean;
  splitPerAbi?: boolean;
  clean?: boolean;
  verbose?: boolean;
  json?: boolean;
  config?: string;
}): BuildOptions {
  if (!raw.dev && !raw.prod) {
    throw new Error('Flavor required: --dev or --prod');
  }
  if (raw.dev && raw.prod) {
    throw new Error('Cannot use both --dev and --prod');
  }

  const flavor = raw.dev ? 'dev' : 'prod';

  // normalize target aliases
  let target = raw.target ?? 'all';
  if (target === 'aab') target = 'appbundle';
  if (target === 'ios') target = 'ipa';
  if (!['all', 'apk', 'appbundle', 'ipa'].includes(target)) {
    throw new Error(`Invalid target: ${target}. Use all, apk, appbundle, ipa, ios`);
  }

  return {
    flavor: flavor as 'dev' | 'prod',
    target: target as 'all' | 'apk' | 'appbundle' | 'ipa',
    upload: raw.upload ?? false,
    splitPerAbi: raw.splitPerAbi ?? false,
    clean: raw.clean ?? false,
    verbose: raw.verbose ?? false,
    json: raw.json ?? false,
    configPath: raw.config,
  };
}
