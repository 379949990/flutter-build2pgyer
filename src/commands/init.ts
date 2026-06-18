import { writeFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { execSync } from 'node:child_process';
import { CONFIG_TEMPLATE } from '../config/defaults.js';

const CONFIG_NAME = 'build2pgyer.json';

/**
 * Detect an available IDE/editor and return its CLI command.
 */
function detectEditor(): string | null {
  const editors = ['code', 'cursor'];
  for (const editor of editors) {
    try {
      execSync(`which ${editor}`, { stdio: 'pipe' });
      return editor;
    } catch {
      // not found, try next
    }
  }
  return null;
}

/**
 * Init command: generates build2pgyer.json template in CWD.
 */
export function runInit(options: { force?: boolean }): void {
  const configPath = resolve(process.cwd(), CONFIG_NAME);

  if (existsSync(configPath) && !options.force) {
    console.log(`Config already exists: ${configPath}`);
    console.log('Use --force to overwrite.');
    return;
  }

  writeFileSync(configPath, CONFIG_TEMPLATE, 'utf-8');
  console.log(`Generated: ${configPath}`);

  const editor = detectEditor();
  if (editor) {
    try {
      execSync(`${editor} "${configPath}"`, { stdio: 'ignore' });
      console.log(`Opened in ${editor}.`);
      return;
    } catch {
      // editor failed to open, fall through
    }
  }

  console.log(`\nEdit ${configPath} to configure your project, then run:`);
  console.log('  npx build2pgyer --dev');
}
