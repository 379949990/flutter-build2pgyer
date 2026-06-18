import { loadConfig, assertProdApi } from '../config/loader.js';
import { normalizeArgs } from '../cli/args.js';
import { buildAndroid } from '../platform/android.js';
import { buildIos } from '../platform/ios.js';
import { buildParallel } from '../platform/parallel.js';
import { resolveFlutterCmd } from '../platform/flutter.js';
import { uploadToPgyer, formatUploadResult } from '../upload/pgyer.js';
import { generateReport, formatReportText } from '../utils/report.js';
import { createLogger } from '../utils/logger.js';
import { execa } from 'execa';
import { globSync } from 'node:fs';
import { resolve } from 'node:path';
import type { BuildOptions, ResolvedConfig } from '../types/config.js';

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

    const log = createLogger({
      logging: { level: options.verbose ? 'debug' : config.logging.level },
    });

    // ---- prod gate (runtime, not configurable) ----
    if (options.flavor === 'prod') {
      assertProdApi(config.env.env_file);
    }

    // ---- clean ----
    if (options.clean) {
      log.info('Cleaning...');
      const flutterArgs = await resolveFlutterCmd(config);
      const flutterBin = flutterArgs[0]!; await execa(flutterBin, [...flutterArgs.slice(1), "clean"], { stdio: 'inherit', reject: true });
    }

    // ---- warnings (suppressed by -y) ----
    const isNonRecommended =
      (options.flavor === 'prod' && (config.env.android_target === 'apk' || options.target === 'apk')) ||
      (options.flavor === 'dev' && (config.env.android_target === 'appbundle' || options.target === 'appbundle'));

    if (isNonRecommended && !options.yes) {
      log.warn('Non-recommended combination — use -y to suppress this warning.');
    }

    // ---- build ----
    log.info(`Building ${options.flavor} · target=${options.target}`);
    if (options.target === 'all') {
      await buildParallel(config, options);
    } else if (options.target === 'apk' || options.target === 'appbundle') {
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

      const files = globSync('build/**/*.{apk,ipa,aab}', { cwd: process.cwd() });
      for (const f of files) {
        const artifact = resolve(process.cwd(), f);
        console.log(`📤 Uploading ${artifact}...`);
        try {
          const result = await uploadToPgyer(artifact, apiKey, {
            installType: config.pgyer.install_type,
            password: config.pgyer.password || undefined,
            updateDescription: config.pgyer.update_description || undefined,
            buildName: config.pgyer.build_name || undefined,
            channelShortcut: config.pgyer.channel_shortcut || undefined,
          });
          console.log(formatUploadResult(result));
          pgyerUrl = `https://www.pgyer.com/${result.data?.buildShortCutUrl ?? ''}`;
        } catch (err: unknown) {
          const msg = err instanceof Error ? err.message : String(err);
          console.error(`Upload failed: ${msg}`);
        }
      }
    }

    // ---- report ----
    const report = await generateReport(options.flavor, options.target, startTime);
    if (pgyerUrl) report.pgyerUrl = pgyerUrl;
    console.log(options.json ? JSON.stringify(report, null, 2) : formatReportText(report));

  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error(`error: ${msg}`);
    process.exit(EXIT_BUILD);
  }
}
