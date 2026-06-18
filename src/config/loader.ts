import { readFileSync, existsSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { validateConfig } from './schema.js';
import { DEFAULT_CONFIG } from './defaults.js';
import { findConfigFile } from '../utils/find.js';
import type { Build2PgyerConfig, BuildOptions, ResolvedConfig } from '../types/config.js';

/**
 * Load .env file from a directory into process.env.
 * Simple parser — one KEY=VALUE per line, ignores comments and blank lines.
 */
function loadEnvFile(dir: string): void {
  const envPath = resolve(dir, '.env');
  if (!existsSync(envPath)) return;

  const content = readFileSync(envPath, 'utf-8');
  for (const line of content.split('\n')) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eqIdx = trimmed.indexOf('=');
    if (eqIdx === -1) continue;
    const key = trimmed.slice(0, eqIdx).trim();
    const value = trimmed.slice(eqIdx + 1).trim().replace(/^["']|["']$/g, '');
    // Only set if not already set in environment (external env takes precedence)
    if (!(key in process.env)) {
      process.env[key] = value;
    }
  }
}

/**
 * Load, merge, and validate configuration:
 *   1. Find build2pgyer.json (discovery chain)
 *   2. Load .env from CWD and config file directory
 *   3. Parse + validate with Zod
 *   4. Interpolate env vars (${VAR} syntax)
 *   5. Merge with CLI dynamic options → ResolvedConfig
 */
export function loadConfig(options: BuildOptions): ResolvedConfig {
  // Load .env files (CWD takes priority, then config dir)
  loadEnvFile(process.cwd());

  let raw: unknown;
  const configPath = options.configPath ?? findConfigFile(process.cwd());

  if (configPath) {
    // Also load .env from config file's directory
    loadEnvFile(dirname(configPath));
    const content = readFileSync(configPath, 'utf-8');
    raw = JSON.parse(content);
  }

  const staticConfig: Build2PgyerConfig = raw
    ? validateConfig(raw)
    : { ...DEFAULT_CONFIG };

  // Interpolate environment variables in pgyer config
  if (staticConfig.pgyer) {
    staticConfig.pgyer = interpolateEnv(staticConfig.pgyer) as Build2PgyerConfig['pgyer'];
  }

  const envConfig = staticConfig.environments[options.flavor];
  if (!envConfig) {
    throw new Error(`Environment "${options.flavor}" not found in config`);
  }

  return {
    flavor: options.flavor,
    env: envConfig,
    flutter: staticConfig.flutter,
    pgyer: staticConfig.pgyer,
    logging: staticConfig.logging,
    options,
  };
}

/**
 * Replace ${VAR_NAME} placeholders with process.env values.
 */
function interpolateEnv<T>(obj: T): T {
  const str = JSON.stringify(obj);
  const interpolated = str.replace(/\$\{([^}]+)\}/g, (_, name: string) => process.env[name] ?? '');
  return JSON.parse(interpolated) as T;
}

/**
 * Check prod required_fields gate — throws if any field in env JSON is empty.
 */
export function assertRequiredFields(envFilePath: string, requiredFields: string[]): void {
  if (requiredFields.length === 0) return;

  const absPath = resolve(process.cwd(), envFilePath);
  if (!existsSync(absPath)) {
    throw new Error(`Env file not found: ${absPath}`);
  }

  const envData = JSON.parse(readFileSync(absPath, 'utf-8')) as Record<string, unknown>;

  for (const field of requiredFields) {
    const value = envData[field];
    if (value === undefined || value === null || value === '') {
      throw new Error(
        `Required field "${field}" is empty in ${envFilePath}. Set it before prod builds.`,
      );
    }
  }
}
