import { readFileSync, existsSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { parse as parseYaml } from 'yaml';
import { validateConfig } from './schema.js';
import { DEFAULT_CONFIG } from './defaults.js';
import { findConfigFile } from '../utils/find.js';
import type { Build2PgyerConfig, BuildOptions, ResolvedConfig } from '../types/config.js';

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
    if (!(key in process.env)) process.env[key] = value;
  }
}

export function loadConfig(options: BuildOptions): ResolvedConfig {
  loadEnvFile(process.cwd());

  let raw: unknown;
  const configPath = options.configPath ?? findConfigFile(process.cwd());

  if (configPath) {
    loadEnvFile(dirname(configPath));
    const content = readFileSync(configPath, 'utf-8');
    if (configPath.endsWith('.yaml') || configPath.endsWith('.yml')) {
      raw = parseYaml(content);
    } else if (configPath.endsWith('.json')) {
      raw = JSON.parse(content);
    } else {
      try { raw = parseYaml(content); } catch { raw = JSON.parse(content); }
    }
  }

  const staticConfig: Build2PgyerConfig = raw ? validateConfig(raw) : { ...DEFAULT_CONFIG };

  if (staticConfig.pgyer) {
    staticConfig.pgyer = interpolateEnv(staticConfig.pgyer) as Build2PgyerConfig['pgyer'];
  }

  const envConfig = staticConfig.environments[options.flavor];
  if (!envConfig) throw new Error(`Environment "${options.flavor}" not found in config`);

  return {
    flavor: options.flavor,
    env: envConfig,
    flutter: staticConfig.flutter,
    pgyer: staticConfig.pgyer,
    logging: staticConfig.logging,
    options,
  };
}

function interpolateEnv<T>(obj: T): T {
  const str = JSON.stringify(obj);
  const interpolated = str.replace(/\$\{([^}]+)\}/g, (_, name: string) => process.env[name] ?? '');
  return JSON.parse(interpolated) as T;
}

/**
 * Prod safety gate: checks that API_BASE_URL is non-empty in the env JSON.
 * Hardcoded — not configurable. Prod builds always require a real API URL.
 */
export function assertProdApi(envFilePath: string): void {
  const absPath = resolve(process.cwd(), envFilePath);
  if (!existsSync(absPath)) throw new Error(`Env file not found: ${absPath}`);
  const envData = JSON.parse(readFileSync(absPath, 'utf-8')) as Record<string, unknown>;
  const url = envData['API_BASE_URL'];
  if (url === undefined || url === null || url === '') {
    throw new Error(`API_BASE_URL is empty in ${envFilePath}. Set it before prod builds.`);
  }
}
