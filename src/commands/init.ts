import { writeFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { execSync } from 'node:child_process';
import { CONFIG_TEMPLATE } from '../config/defaults.js';

const CONFIG_NAME = 'build2pgyer.config.yaml';

function detectEditor(): string | null {
  for (const editor of ['code', 'cursor']) {
    try { execSync(`which ${editor}`, { stdio: 'pipe' }); return editor; } catch { /* */ }
  }
  return null;
}

export function runInit(options: { force?: boolean }): void {
  // Verify we're in a Flutter project
  const pubspec = resolve(process.cwd(), 'pubspec.yaml');
  if (!existsSync(pubspec)) {
    console.error('❌ Not a Flutter project directory — pubspec.yaml not found.');
    console.error('   Run this command from your Flutter project root.');
    process.exit(1);
  }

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
    try { execSync(`${editor} "${configPath}"`, { stdio: 'ignore' }); console.log(`Opened in ${editor}.`); return; } catch { /* */ }
  }

  console.log(`\nEdit ${configPath} to configure your project, then run:`);
  console.log('  npx build2pgyer --dev');
}
