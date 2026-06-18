import { loadConfig, assertRequiredFields } from '../config/loader.js';
import { normalizeArgs } from '../cli/args.js';
import { buildAndroid } from '../platform/android.js';
import { buildIos } from '../platform/ios.js';
import { buildParallel } from '../platform/parallel.js';
import { resolveFlutterCmd } from '../platform/flutter.js';
import { uploadToPgyer, formatUploadResult } from '../upload/pgyer.js';
import { execa } from 'execa';
import { globSync } from 'node:fs';
import { resolve, join } from 'node:path';
import type { BuildOptions, ResolvedConfig } from '../types/config.js';

/**
 * Find the largest artifact in an output directory.
 */
function findArtifact(dir: string): string | null {
  const absDir = resolve(process.cwd(), dir);
  try {
    const files = globSync('**/*.{apk,ipa,aab}', { cwd: absDir });
    if (files.length === 0) return null;
    return join(absDir, files[0]!);
  } catch {
    return null;
  }
}

export async function runBuild(rawArgs: Record<string, unknown>): Promise<void> {
  const options: BuildOptions = normalizeArgs(rawArgs);
  const config: ResolvedConfig = loadConfig(options);

  // ---- prod gate ----
  if (options.flavor === 'prod' && config.env.required_fields.length > 0) {
    assertRequiredFields(config.env.env_file, config.env.required_fields);
  }

  // ---- clean if requested ----
  if (options.clean) {
    console.log('🧹 Cleaning...');
    const flutterCmd = await resolveFlutterCmd(config);
    await execa(flutterCmd, ['clean'], { stdio: 'inherit', reject: true });
  }

  // ---- determine what to build ----
  if (options.target === 'all') {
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
    const apiKey = config.pgyer.api_key;
    if (!apiKey) {
      console.error('Pgyer API key not set. Set PGYER_API_KEY or configure pgyer.api_key.');
      process.exit(5);
    }

    const androidArtifact = findArtifact('build/app/outputs/flutter-apk') ??
      findArtifact('build/app/outputs/bundle/release');
    const iosArtifact = findArtifact('build/ios/ipa');

    const artifacts = [androidArtifact, iosArtifact].filter(Boolean) as string[];
    if (artifacts.length === 0) {
      console.warn('No build artifacts found to upload.');
      return;
    }

    for (const artifact of artifacts) {
      console.log(`📤 Uploading ${artifact}...`);
      try {
        const result = await uploadToPgyer(artifact, apiKey, {
          installType: config.pgyer.install_type,
          password: config.pgyer.password || undefined,
        });
        console.log(formatUploadResult(result));
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : String(err);
        console.error(`Upload failed for ${artifact}: ${msg}`);
      }
    }
  }

  if (options.json) {
    console.log(JSON.stringify({ flavor: options.flavor, target: options.target, status: 'ok' }));
  }
}
