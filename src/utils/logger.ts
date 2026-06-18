import type { Build2PgyerConfig } from '../types/config.js';

type LogLevel = 'debug' | 'info' | 'warn' | 'error';

const LEVEL_ORDER: Record<LogLevel, number> = {
  debug: 0,
  info: 1,
  warn: 2,
  error: 3,
};

/**
 * Simple structured logger. Level is driven by config.
 */
export function createLogger(config: { logging?: { level?: string } } | null) {
  const level = (config?.logging?.level ?? 'info') as LogLevel;
  const threshold = LEVEL_ORDER[level] ?? LEVEL_ORDER.info;

  function log(level: LogLevel, msg: string) {
    if (LEVEL_ORDER[level] < threshold) return;
    const ts = new Date().toISOString();
    const tag = level.toUpperCase();
    process.stderr.write(`[${ts}] [${tag}] ${msg}\n`);
  }

  return {
    debug: (msg: string) => log('debug', msg),
    info: (msg: string) => log('info', msg),
    warn: (msg: string) => log('warn', msg),
    error: (msg: string) => log('error', msg),
  };
}
