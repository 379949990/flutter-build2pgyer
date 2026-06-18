import { describe, it, expect } from 'vitest';
import { normalizeArgs } from '../../cli/args.js';

describe('normalizeArgs', () => {
  it('parses --dev with default target "all"', () => {
    const result = normalizeArgs({ dev: true });
    expect(result.flavor).toBe('dev');
    expect(result.target).toBe('all');
    expect(result.upload).toBe(false);
  });

  it('parses --prod ipa', () => {
    const result = normalizeArgs({ prod: true, target: 'ipa' });
    expect(result.flavor).toBe('prod');
    expect(result.target).toBe('ipa');
  });

  it('normalizes "aab" alias to "appbundle"', () => {
    const result = normalizeArgs({ dev: true, target: 'aab' });
    expect(result.target).toBe('appbundle');
  });

  it('normalizes "ios" alias to "ipa"', () => {
    const result = normalizeArgs({ dev: true, target: 'ios' });
    expect(result.target).toBe('ipa');
  });

  it('sets --upload flag', () => {
    const result = normalizeArgs({ dev: true, upload: true });
    expect(result.upload).toBe(true);
  });

  it('sets --split-per-abi flag', () => {
    const result = normalizeArgs({ dev: true, splitPerAbi: true });
    expect(result.splitPerAbi).toBe(true);
  });

  it('sets --clean flag', () => {
    const result = normalizeArgs({ dev: true, clean: true });
    expect(result.clean).toBe(true);
  });

  it('throws when no flavor specified', () => {
    expect(() => normalizeArgs({})).toThrow('Flavor required');
  });

  it('throws when both --dev and --prod', () => {
    expect(() => normalizeArgs({ dev: true, prod: true })).toThrow('Cannot use both');
  });

  it('throws on invalid target', () => {
    expect(() => normalizeArgs({ dev: true, target: 'wasm' })).toThrow('Invalid target');
  });
});
