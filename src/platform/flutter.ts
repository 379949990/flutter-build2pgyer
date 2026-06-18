import { execa } from 'execa';
import type { ResolvedConfig } from '../types/config.js';

/**
 * Resolve the Flutter command to use based on config preference.
 * Returns ['fvm', 'flutter'] or ['flutter'].
 */
export async function resolveFlutterCmd(config: ResolvedConfig): Promise<string[]> {
  if (config.flutter.use_fvm === true) return ['fvm', 'flutter'];
  if (config.flutter.use_fvm === false) return ['flutter'];

  // 'auto' — detect if fvm is available
  try {
    await execa('fvm', ['--version'], { stdio: 'pipe' });
    return ['fvm', 'flutter'];
  } catch {
    return ['flutter'];
  }
}
