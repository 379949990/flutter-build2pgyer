import { existsSync } from 'node:fs';
import { resolve, dirname } from 'node:path';

const CONFIG_FILE_NAME = 'build2pgyer.json';

/**
 * Walk up from `startDir` to the filesystem root, looking for build2pgyer.json.
 * Returns the first match, or null.
 */
export function findConfigFile(startDir: string): string | null {
  let current = resolve(startDir);

  while (true) {
    const candidate = resolve(current, CONFIG_FILE_NAME);
    if (existsSync(candidate)) return candidate;

    const parent = dirname(current);
    if (parent === current) break; // reached filesystem root
    current = parent;
  }

  // Fallback: check global user config
  const home = process.env.HOME ?? process.env.USERPROFILE;
  if (home) {
    const globalConfig = resolve(home, '.config', 'build2pgyer', 'config.json');
    if (existsSync(globalConfig)) return globalConfig;
    // Alternate location
    const altGlobal = resolve(home, '.config', 'build2pgyer.json');
    if (existsSync(altGlobal)) return altGlobal;
  }

  return null;
}
