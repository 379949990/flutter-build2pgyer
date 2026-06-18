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
import { Listr } from 'listr2';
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

    // ---- prod gate ----
    if (options.flavor === 'prod') {
      assertProdApi(config.env.env_file);
    }

    // ---- clean ----
    if (options.clean) {
      log.info('Cleaning...');
      const flutterArgs = await resolveFlutterCmd(config);
      await execa(flutterArgs[0]!, [...flutterArgs.slice(1), 'clean'], { stdio: 'inherit', reject: true });
    }

    // ---- warnings ----
    const isNonRecommended =
      (options.flavor === 'prod' && (config.env.android_target === 'apk' || options.target === 'apk')) ||
      (options.flavor === 'dev' && (config.env.android_target === 'appbundle' || options.target === 'appbundle'));

    if (isNonRecommended && !options.yes) {
      log.warn('Non-recommended combination — use -y to suppress this warning.');
    }

    // ---- build (always uses listr2 for visual progress) ----
    if (options.target === 'all') {
      await buildParallel(config, options);
    } else if (options.target === 'apk' || options.target === 'appbundle') {
      const target = options.target;
      const listr = new Listr([
        {
          title: `Android ${target.toUpperCase()}`,
          task: async (_ctx, task) => {
            task.output = 'Building...';
            const result = await buildAndroid(config!, target, options.splitPerAbi);
            task.title = `✅ Android ${target.toUpperCase()} — ${result.artifactPath}`;
          },
        },
      ], { rendererOptions: { collapseSkips: false } });
      await listr.run();
    } else if (options.target === 'ipa') {
      const listr = new Listr([
        {
          title: 'iOS IPA',
          task: async (_ctx, task) => {
            task.output = 'Building...';
            const result = await buildIos(config!);
            task.title = `✅ iOS IPA — ${result.artifactPath}`;
          },
        },
      ], { rendererOptions: { collapseSkips: false } });
      await listr.run();
    }

    // ---- upload ----
    let pgyerUrl: string | undefined;
    if (options.upload) {
      const apiKey = config.pgyer.api_key;
      if (!apiKey) {
        console.error('Pgyer API key not set.');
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
          console.error(`Upload failed: ${err instanceof Error ? err.message : String(err)}`);
        }
      }
    }

    // ---- report (only relevant artifacts) ----
    const report = await generateReport(options.flavor, options.target, startTime);
    if (pgyerUrl) report.pgyerUrl = pgyerUrl;
    console.log(options.json ? JSON.stringify(report, null, 2) : formatReportText(report));

  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error(`error: ${msg}`);
    process.exit(EXIT_BUILD);
  }
}
