import { loadConfig, assertProdApi } from '../config/loader.js';
import { normalizeArgs } from '../cli/args.js';
import { buildAndroid } from '../platform/android.js';
import { buildIos } from '../platform/ios.js';
import { buildParallel } from '../platform/parallel.js';
import { resolveFlutterCmd } from '../platform/flutter.js';
import { uploadToPgyer, formatUploadResult, getQrUrl } from '../upload/pgyer.js';
import { scanPlatform, formatPlatformSection, formatSummary, generateReport } from '../utils/report.js';
import { createLogger } from '../utils/logger.js';
import { execa } from 'execa';
import { Listr } from 'listr2';
import { createInterface } from 'node:readline';
import type { BuildOptions, ResolvedConfig } from '../types/config.js';
import type { ArtifactInfo } from '../utils/report.js';

export const EXIT_BUILD = 3;
export const EXIT_UPLOAD = 5;

async function promptUpload(): Promise<boolean> {
  if (!process.stdout.isTTY) return false;
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  return new Promise((resolve) => {
    rl.question('\n📤 Upload to Pgyer? [y/N] ', (answer: string) => {
      rl.close();
      resolve(answer.toLowerCase() === 'y' || answer.toLowerCase() === 'yes');
    });
  });
}

function renderQr(url: string): void {
  try {
    const qrcode = require('qrcode-terminal');
    qrcode.generate(url, { small: true });
  } catch { /* qrcode-terminal may not be available */ }
}

async function doUpload(config: ResolvedConfig, artifacts: ArtifactInfo[]): Promise<void> {
  const apiKey = config.pgyer.api_key;
  if (!apiKey) {
    console.error('Pgyer API key not set.');
    return;
  }

  const releaseArtifacts = artifacts.filter((a) => {
    // Only release APK (not debug), AAB, IPA
    if (a.type === 'apk' && a.path.includes('debug')) return false;
    return true;
  });

  if (releaseArtifacts.length === 0) {
    console.log('No release artifacts to upload.');
    return;
  }

  // Upload in parallel
  const results = await Promise.allSettled(
    releaseArtifacts.map(async (a) => {
      console.log(`\n📤 Uploading ${a.path} to Pgyer...`);
      try {
        return await uploadToPgyer(a.path, apiKey, {
          installType: config.pgyer.install_type,
          password: config.pgyer.password || undefined,
          updateDescription: config.pgyer.update_description || undefined,
          buildName: config.pgyer.build_name || undefined,
          channelShortcut: config.pgyer.channel_shortcut || undefined,
        });
      } catch (err: unknown) {
        throw new Error(`${err instanceof Error ? err.message : String(err)}`);
      }
    }),
  );

  console.log('\n' + '═'.repeat(42));
  for (const r of results) {
    if (r.status === 'fulfilled') {
      console.log(formatUploadResult(r.value));
      const qrUrl = getQrUrl(r.value);
      if (qrUrl) renderQr(qrUrl);
    } else {
      console.error(`❌ ${r.reason}`);
    }
  }
  console.log('═'.repeat(42));
}

export async function runBuild(rawArgs: Record<string, unknown>): Promise<void> {
  const startTime = new Date();
  let config: ResolvedConfig | null = null;

  try {
    const options: BuildOptions = normalizeArgs(rawArgs);
    config = loadConfig(options);
    const log = createLogger({ logging: { level: options.verbose ? 'debug' : config.logging.level } });

    // ---- prod gate ----
    if (options.flavor === 'prod') assertProdApi(config.env.env_file);

    // ---- clean ----
    if (options.clean) {
      const fa = await resolveFlutterCmd(config);
      await execa(fa[0]!, [...fa.slice(1), 'clean'], { stdio: 'inherit', reject: true });
    }

    // ---- build ----
    const sep = '═'.repeat(42);
    console.log(`\n${sep}`);

    if (options.target === 'all') {
      await buildParallel(config, options);
    } else if (options.target === 'apk' || options.target === 'appbundle') {
      const target = options.target;
      const listr = new Listr([{
        title: `Android ${target.toUpperCase()}`,
        task: async (_ctx, task) => {
          task.output = 'Building...';
          const result = await buildAndroid(config!, target, options.splitPerAbi);
          task.title = `✅ Android ${target.toUpperCase()} — ${result.artifactPath}`;
        },
      }]);
      await listr.run();
    } else if (options.target === 'ipa') {
      const listr = new Listr([{
        title: 'iOS IPA',
        task: async (_ctx, task) => {
          task.output = 'Building...';
          const result = await buildIos(config!);
          task.title = `✅ iOS IPA — ${result.artifactPath}`;
        },
      }]);
      await listr.run();
    }

    // ---- per-platform artifacts ----
    const androidApks = scanPlatform('build/app/outputs/flutter-apk', 'android', 'apk');
    const androidAabs = scanPlatform('build/app/outputs/bundle/release', 'android', 'aab');
    const iosIpas = scanPlatform('build/ios/ipa', 'ios', 'ipa');

    if (options.target === 'all' || options.target === 'apk') {
      console.log(formatPlatformSection('Android APK — build/app/outputs/flutter-apk', androidApks));
    }
    if (options.target === 'all' || options.target === 'appbundle') {
      console.log(formatPlatformSection('Android AAB — build/app/outputs/bundle/release', androidAabs));
    }
    if (options.target === 'all' || options.target === 'ipa') {
      console.log(formatPlatformSection('iOS IPA — build/ios/ipa', iosIpas));
    }

    console.log(`\n${sep}`);

    // ---- upload prompt ----
    const allArtifacts = [...androidApks, ...androidAabs, ...iosIpas];
    const shouldUpload =
      options.upload ||
      (!options.yes && config.pgyer.api_key && (await promptUpload()));

    if (shouldUpload) {
      await doUpload(config, allArtifacts);
    }

    // ---- final summary ----
    const report = await generateReport(options.flavor, options.target, startTime);
    console.log(options.json ? JSON.stringify(report, null, 2) : formatSummary(report));

  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error(`\n❌ ${msg}`);
    process.exit(EXIT_BUILD);
  }
}
