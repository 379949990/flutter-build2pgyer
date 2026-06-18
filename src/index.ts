#!/usr/bin/env node
import { Command } from 'commander';

const pkg = {
  version: '1.0.0',
  description: 'Flutter multi-platform release build & Pgyer distribution CLI',
};

const program = new Command();

program
  .name('build2pgyer')
  .description(pkg.description)
  .version(pkg.version, '-v, --version', 'output version number');

// ---- build command ----
program
  .option('-d, --dev', 'use dev flavor (env/dev.json)')
  .option('-p, --prod', 'use prod flavor (env/prod.json)')
  .argument('[target]', 'build target: all (default), apk, appbundle, aab, ipa, ios', 'all')
  .option('--upload', 'upload to Pgyer after build')
  .option('--split-per-abi', 'split APK per CPU ABI')
  .option('--clean', 'run fvm flutter clean before build')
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

// ---- doctor command ----
program
  .command('doctor')
  .description('check build environment')
  .option('--json', 'output as JSON')
  .action(async (options) => {
    try {
      const { runDoctor } = await import('./commands/doctor.js');
      await runDoctor(options);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      console.error(`error: ${msg}`);
      process.exit(1);
    }
  });

// ---- upload command ----
program
  .command('upload')
  .description('upload a file to Pgyer')
  .argument('<file>', 'path to .apk or .ipa file')
  .action((_file) => {
    console.log('build2pgyer upload — placeholder (M3)');
  });

// ---- init command ----
program
  .command('init')
  .description('generate build2pgyer.json template')
  .option('--force', 'overwrite existing file')
  .action((_options) => {
    console.log('build2pgyer init — placeholder (M3)');
  });

program.parse();
