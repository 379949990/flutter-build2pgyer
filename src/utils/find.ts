import { existsSync } from 'node:fs';
import { resolve, dirname } from 'node:path';

const CONFIG_NAMES = ['build2pgyer.config.yaml', 'build2pgyer.config.yml', 'build2pgyer.json'];

/**
 * Walk up from startDir to filesystem root, looking for config file.
 * Returns the first match, or null.
 */
export function findConfigFile(startDir: string): string | null {
  let current = resolve(startDir);

  while (true) {
    for (const name of CONFIG_NAMES) {
      const candidate = resolve(current, name);
      if (existsSync(candidate)) return candidate;
    }
    const parent = dirname(current);
    if (parent === current) break;
    current = parent;
  }

  // Fallback: global user config
  const home = process.env.HOME ?? process.env.USERPROFILE;
  if (home) {
    for (const name of CONFIG_NAMES) {
      const p = resolve(home, '.config', 'build2pgyer', name);
      if (existsSync(p)) return p;
    }
  }

  return null;
}
