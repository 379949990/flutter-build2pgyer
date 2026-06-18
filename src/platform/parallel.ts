import { Listr, type ListrTask } from 'listr2';
import { buildAndroid } from './android.js';
import { buildIos } from './ios.js';
import type { ResolvedConfig } from '../types/config.js';
import type { BuildOptions } from '../types/config.js';

interface BuildCtx {
  androidOutput?: string;
  iosOutput?: string;
}

/**
 * Run Android + iOS builds in parallel using listr2 for visual progress.
 * Shows two concurrent task lines with spinners.
 */
export async function buildParallel(
  config: ResolvedConfig,
  options: BuildOptions,
): Promise<void> {
  const tasks: ListrTask<BuildCtx>[] = [];

  // Android task
  tasks.push({
    title: `Android ${config.env.android_target.toUpperCase()}`,
    task: async (ctx, task) => {
      task.output = 'Building...';
      try {
        const result = await buildAndroid(config, config.env.android_target, options.splitPerAbi);
        ctx.androidOutput = result.artifactPath;
        task.title = `✅ Android ${config.env.android_target.toUpperCase()} — ${result.artifactPath}`;
        // eslint-disable-next-line @typescript-eslint/no-unused-vars
      } catch (err) {
        task.title = `❌ Android ${config.env.android_target.toUpperCase()} — failed`;
        throw err;
      }
    },
  });

  // iOS task
  tasks.push({
    title: `iOS ${config.env.ios_export_method.toUpperCase()} IPA`,
    task: async (ctx, task) => {
      task.output = 'Building...';
      try {
        const result = await buildIos(config);
        ctx.iosOutput = result.artifactPath;
        task.title = `✅ iOS ${config.env.ios_export_method.toUpperCase()} IPA — ${result.artifactPath}`;
        // eslint-disable-next-line @typescript-eslint/no-unused-vars
      } catch (err) {
        task.title = `❌ iOS ${config.env.ios_export_method.toUpperCase()} IPA — failed`;
        throw err;
      }
    },
    // eslint-disable-next-line @typescript-eslint/no-empty-function
    skip: () => false,
  });

  const listr = new Listr<BuildCtx>(tasks, {
    concurrent: true,
    rendererOptions: { collapseSkips: false },
    collectErrors: 'full',
    exitOnError: false,
  });

  await listr.run();
}
