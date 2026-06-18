import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { Build2PgyerConfigSchema } from '../../config/schema.js';

function loadFixture(name: string) {
  const p = resolve(__dirname, 'fixtures', name);
  return JSON.parse(readFileSync(p, 'utf-8'));
}

describe('Build2PgyerConfigSchema', () => {
  it('validates a complete valid config', () => {
    const raw = loadFixture('valid-config.json');
    const result = Build2PgyerConfigSchema.safeParse(raw);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.environments.dev.android_target).toBe('apk');
      expect(result.data.environments.prod.ios_export_method).toBe('app-store');
    }
  });

  it('rejects config missing prod environment', () => {
    const raw = loadFixture('missing-env.json');
    const result = Build2PgyerConfigSchema.safeParse(raw);
    expect(result.success).toBe(false);
  });

  it('rejects unknown version', () => {
    const raw = loadFixture('bad-version.json');
    const result = Build2PgyerConfigSchema.safeParse(raw);
    expect(result.success).toBe(false);
  });

  it('applies defaults when optional fields are missing', () => {
    const raw = loadFixture('valid-config.json');
    delete raw.flutter;
    delete raw.pgyer;
    delete raw.logging;
    const result = Build2PgyerConfigSchema.safeParse(raw);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.flutter.use_fvm).toBe('auto');
      expect(result.data.pgyer.api_key).toBe('');
    }
  });

  it('rejects invalid android_target', () => {
    const raw = loadFixture('valid-config.json');
    raw.environments.dev.android_target = 'wasm';
    const result = Build2PgyerConfigSchema.safeParse(raw);
    expect(result.success).toBe(false);
  });

  it('rejects invalid ios_export_method', () => {
    const raw = loadFixture('valid-config.json');
    raw.environments.dev.ios_export_method = 'debug';
    const result = Build2PgyerConfigSchema.safeParse(raw);
    expect(result.success).toBe(false);
  });
});
