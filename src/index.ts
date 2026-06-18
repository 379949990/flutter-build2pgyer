#!/usr/bin/env node
import { Command } from 'commander';

const pkg = { version: '1.0.0', description: 'Flutter multi-platform release build & Pgyer distribution CLI' };

const program = new Command();

program
  .name('build2pgyer')
  .description(pkg.description)
  .version(pkg.version, '-v, --version', 'output version number');

// ---- build ----
program
  .option('-d, --dev', 'use dev flavor')
  .option('-p, --prod', 'use prod flavor')
  .argument('[target]', 'build target: all (default), apk, appbundle, aab, ipa, ios', 'all')
  .option('--upload', 'upload to Pgyer after build')
  .option('--split-per-abi', 'split APK per CPU ABI')
  .option('--clean', 'run flutter clean before build')
  .option('-y, --yes', 'skip warnings, use all defaults (CI mode)')
  .option('--verbose', 'verbose logging')
  .option('--json', 'output artifact manifest as JSON')
  .option('--config <path>', 'explicit config file path')
  .action(async (target, options) => {
    try {
      const { runBuild } = await import('./commands/build.js');
      await runBuild({ ...options, target });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      console.error(`error: ${msg}`);
      process.exit(1);
    }
  });

// ---- doctor ----
program.command('doctor').description('check build environment').option('--json', 'output as JSON')
  .action(async (opts) => {
    try { const { runDoctor } = await import('./commands/doctor.js'); await runDoctor(opts); } catch (err: unknown) {
      console.error(`error: ${err instanceof Error ? err.message : String(err)}`); process.exit(1);
    }
  });

// ---- upload ----
program.command('upload').description('upload .apk/.ipa to Pgyer').argument('<file>', '.apk or .ipa path')
  .action(async (file: string) => {
    try { const { runUpload } = await import('./commands/upload.js'); await runUpload(file); } catch (err: unknown) {
      console.error(`error: ${err instanceof Error ? err.message : String(err)}`); process.exit(1);
    }
  });

// ---- init ----
program.command('init').description('generate build2pgyer.config.yaml').option('--force', 'overwrite existing')
  .action((opts: { force?: boolean }) => {
    const { runInit } = require('./commands/init.js'); runInit({ force: !!opts.force });
  });

program.parse();
