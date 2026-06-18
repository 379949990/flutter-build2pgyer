import { loadConfig, assertRequiredFields } from '../config/loader.js';
import { normalizeArgs } from '../cli/args.js';
import { buildAndroid } from '../platform/android.js';
import { buildIos } from '../platform/ios.js';
import { buildParallel } from '../platform/parallel.js';
import { resolveFlutterCmd } from '../platform/flutter.js';
import { uploadToPgyer, formatUploadResult } from '../upload/pgyer.js';
import { generateReport, formatReportText } from '../utils/report.js';
import { createLogger } from '../utils/logger.js';
import { execa } from 'execa';
import type { BuildOptions, ResolvedConfig } from '../types/config.js';

// Exit codes
export const EXIT_OK = 0;
export const EXIT_ARGS = 1;
export const EXIT_ENV = 2;
export const EXIT_BUILD = 3;
export const EXIT_GATE = 4;
export const EXIT_UPLOAD = 5;

export async function runBuild(rawArgs: Record<string, unknown>): Promise<void> {
  const startTime = new Date();
  let config: ResolvedConfig | null = null;

  try {
    const options: BuildOptions = normalizeArgs(rawArgs);
    config = loadConfig(options);

    const log = createLogger({ logging: { level: options.verbose ? 'debug' : config.logging.level } });

    // ---- prod gate ----
    if (options.flavor === 'prod' && config.env.required_fields.length > 0) {
      assertRequiredFields(config.env.env_file, config.env.required_fields);
    }

    // ---- clean if requested ----
    if (options.clean) {
      log.info('Cleaning...');
      const flutterCmd = await resolveFlutterCmd(config);
      await execa(flutterCmd, ['clean'], { stdio: 'inherit', reject: true });
    }

    // ---- build ----
    log.info(`Building ${options.flavor} · target=${options.target}`);
    if (options.target === 'all') {
      if (options.flavor === 'prod' && config.env.android_target === 'apk') {
        log.warn('prod flavor usually uses appbundle; building APK anyway.');
      }
      if (options.flavor === 'dev' && config.env.android_target === 'appbundle') {
        log.warn('dev flavor usually uses APK; building App Bundle anyway.');
      }
      await buildParallel(config, options);
    } else if (options.target === 'apk' || options.target === 'appbundle') {
      if (options.flavor === 'prod' && options.target === 'apk') {
        log.warn('prod flavor usually uses appbundle; building APK anyway.');
      }
      if (options.flavor === 'dev' && options.target === 'appbundle') {
        log.warn('dev flavor usually uses APK; building App Bundle anyway.');
      }
      const result = await buildAndroid(config, options.target, options.splitPerAbi);
      log.info(`Android: ${result.artifactPath}`);
    } else if (options.target === 'ipa') {
      const result = await buildIos(config);
      log.info(`iOS: ${result.artifactPath}`);
    }

    // ---- upload ----
    let pgyerUrl: string | undefined;
    if (options.upload) {
      const apiKey = config.pgyer.api_key;
      if (!apiKey) {
        console.error('Pgyer API key not set. Set PGYER_API_KEY or configure pgyer.api_key.');
        process.exit(EXIT_UPLOAD);
      }
      const files = require('fs').globSync('build/**/*.{apk,ipa,aab}', { cwd: process.cwd() });
      const { resolve } = require('path');
      for (const f of files as string[]) {
        const artifact = resolve(process.cwd(), f);
        console.log(`📤 Uploading ${artifact}...`);
        try {
          const result = await uploadToPgyer(artifact, apiKey, {
            installType: config.pgyer.install_type,
            password: config.pgyer.password || undefined,
          });
          console.log(formatUploadResult(result));
          pgyerUrl = `https://www.pgyer.com/${result.data?.buildShortCutUrl ?? ''}`;
        } catch (err: unknown) {
          const msg = err instanceof Error ? err.message : String(err);
          console.error(`Upload failed: ${msg}`);
        }
      }
    }

    // ---- generate report ----
    const report = await generateReport(options.flavor, options.target, startTime);
    if (pgyerUrl) report.pgyerUrl = pgyerUrl;

    if (options.json) {
      console.log(JSON.stringify(report, null, 2));
    } else {
      console.log(formatReportText(report));
    }

  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error(`error: ${msg}`);

    // Try to output partial report even on failure
    if (config) {
      const report = await generateReport(config.flavor, 'failure', startTime);
      report.success = false;
      if (rawArgs.json) {
        console.log(JSON.stringify(report, null, 2));
      }
    }

    process.exit(EXIT_BUILD);
  }
}
