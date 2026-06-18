import { loadConfig, assertRequiredFields } from '../config/loader.js';
import { normalizeArgs } from '../cli/args.js';
import { buildAndroid } from '../platform/android.js';
import { buildIos } from '../platform/ios.js';
import { buildParallel } from '../platform/parallel.js';
import { resolveFlutterCmd } from '../platform/flutter.js';
import { execa } from 'execa';
import type { BuildOptions, ResolvedConfig } from '../types/config.js';

/**
 * Main build command — orchestrates config loading, validation,
 * platform builds (parallel or single), and optional upload.
 */
export async function runBuild(rawArgs: Record<string, unknown>): Promise<void> {
  const options: BuildOptions = normalizeArgs(rawArgs as Parameters<typeof normalizeArgs>[0]);
  const config: ResolvedConfig = loadConfig(options);

  // ---- prod gate ----
  if (options.flavor === 'prod' && config.env.required_fields.length > 0) {
    assertRequiredFields(config.env.env_file, config.env.required_fields);
  }

  // ---- clean if requested ----
  if (options.clean) {
    console.log('🧹 Cleaning...');
    const flutterCmd = await resolveFlutterCmd(config);
    await execa(flutterCmd, ['clean'], {
      stdio: 'inherit',
      reject: true,
    });
  }

  // ---- determine what to build ----
  if (options.target === 'all') {
    // Non-recommended combination warning
    if (options.flavor === 'prod' && config.env.android_target === 'apk') {
      console.warn('⚠  prod flavor usually uses appbundle; building APK anyway.');
    }
    if (options.flavor === 'dev' && config.env.android_target === 'appbundle') {
      console.warn('⚠  dev flavor usually uses APK; building App Bundle anyway.');
    }

    await buildParallel(config, options);
  } else if (options.target === 'apk' || options.target === 'appbundle') {
    if (options.flavor === 'prod' && options.target === 'apk') {
      console.warn('⚠  prod flavor usually uses appbundle; building APK anyway.');
    }
    if (options.flavor === 'dev' && options.target === 'appbundle') {
      console.warn('⚠  dev flavor usually uses APK; building App Bundle anyway.');
    }

    const result = await buildAndroid(config, options.target, options.splitPerAbi);
    console.log(`✅ Android ${options.target.toUpperCase()} — ${result.artifactPath}`);
  } else if (options.target === 'ipa') {
    const result = await buildIos(config);
    console.log(`✅ iOS IPA — ${result.artifactPath}`);
  }

  // ---- upload if requested ----
  if (options.upload) {
    console.log('\n📦 Upload placeholder — will be implemented in M3');
  }

  // ---- summary ----
  if (options.json) {
    console.log(JSON.stringify({ flavor: options.flavor, target: options.target, status: 'ok' }));
  }
}
