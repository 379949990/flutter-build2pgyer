import { z } from 'zod';
import type { Build2PgyerConfig } from '../types/config.js';

/**
 * Zod schema for validating build2pgyer.json at runtime.
 * Mirrors the Build2PgyerConfig TypeScript interface.
 */
export const Build2PgyerConfigSchema = z.object({
  version: z.literal('1'),
  environments: z.object({
    dev: z.object({
      env_file: z.string(),
      android_target: z.enum(['apk', 'appbundle']),
      ios_export_method: z.enum(['ad-hoc', 'app-store', 'development', 'enterprise']),
      required_fields: z.array(z.string()).optional().default([]),
    }),
    prod: z.object({
      env_file: z.string(),
      android_target: z.enum(['apk', 'appbundle']),
      ios_export_method: z.enum(['ad-hoc', 'app-store', 'development', 'enterprise']),
      required_fields: z.array(z.string()).optional().default([]),
    }),
  }),
  flutter: z
    .object({
      use_fvm: z.union([z.boolean(), z.literal('auto')]).default('auto'),
    })
    .default({}),
  pgyer: z
    .object({
      api_key: z.string().optional().default(''),
      install_type: z.number().min(1).max(2).optional().default(2),
      password: z.string().optional().default(''),
    })
    .optional()
    .default({}),
  logging: z
    .object({
      level: z.enum(['debug', 'info', 'warn', 'error']).optional().default('info'),
    })
    .optional()
    .default({}),
});

/**
 * Parse and validate a raw config object. Throws ZodError on failure.
 */
export function validateConfig(raw: unknown): Build2PgyerConfig {
  return Build2PgyerConfigSchema.parse(raw) as Build2PgyerConfig;
}
