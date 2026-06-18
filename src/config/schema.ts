import { z } from 'zod';
import type { Build2PgyerConfig } from '../types/config.js';

const EnvSchema = z.object({
  env_file: z.string(),
  android_target: z.enum(['apk', 'appbundle']),
  ios_export_method: z.enum(['ad-hoc', 'app-store', 'development', 'enterprise']),
});

export const Build2PgyerConfigSchema = z.object({
  version: z.literal('1.0.0'),
  environments: z.object({ dev: EnvSchema, prod: EnvSchema }),
  flutter: z.object({ use_fvm: z.union([z.boolean(), z.literal('auto')]).default('auto') }).default({}),
  pgyer: z.object({
    api_key: z.string().optional().default(''),
    android_app_key: z.string().optional().default(''),
    ios_app_key: z.string().optional().default(''),
    install_type: z.number().min(1).max(3).optional().default(1),
    password: z.string().optional().default(''),
    update_description: z.string().optional().default(''),
    build_name: z.string().optional().default(''),
    channel_shortcut: z.string().optional().default(''),
  }).optional().default({}),
  logging: z.object({ level: z.enum(['debug', 'info', 'warn', 'error']).optional().default('info') }).optional().default({}),
});

export function validateConfig(raw: unknown): Build2PgyerConfig {
  return Build2PgyerConfigSchema.parse(raw) as Build2PgyerConfig;
}
