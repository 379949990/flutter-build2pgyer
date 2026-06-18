#!/usr/bin/env node
import { Command } from 'commander';

// Read package.json for version/description — tsup handles
// __dirname shim for both CJS and ESM bundles.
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
    console.log('build2pgyer — build command placeholder');
    console.log('target:', target);
    console.log('options:', options);
  });

// ---- doctor command ----
program
  .command('doctor')
  .description('check build environment')
  .option('--json', 'output as JSON')
  .action((_options) => {
    console.log('build2pgyer doctor — placeholder');
  });

// ---- upload command ----
program
  .command('upload')
  .description('upload a file to Pgyer')
  .argument('<file>', 'path to .apk or .ipa file')
  .action((_file) => {
    console.log('build2pgyer upload — placeholder');
  });

// ---- init command ----
program
  .command('init')
  .description('generate build2pgyer.json template')
  .option('--force', 'overwrite existing file')
  .action((_options) => {
    console.log('build2pgyer init — placeholder');
  });

program.parse();
