import type { CheckResult } from './checks.js';

const ICONS: Record<CheckResult['status'], string> = {
  pass: '\u2705',   // ✅
  fail: '\u274C',    // ❌
  warn: '\u26A0\uFE0F', // ⚠️
};

/**
 * Render doctor results as human-readable text.
 */
export function reportText(results: CheckResult[]): string {
  const lines: string[] = ['\n\uD83D\uDD0D build2pgyer doctor\n'];
  for (const r of results) {
    lines.push(`  ${ICONS[r.status]} ${r.name}: ${r.message}`);
  }
  const passCount = results.filter((r) => r.status === 'pass').length;
  const warnCount = results.filter((r) => r.status === 'warn').length;
  const failCount = results.filter((r) => r.status === 'fail').length;
  lines.push(`\n  ${passCount} passed, ${warnCount} warnings, ${failCount} failures\n`);
  return lines.join('\n');
}

/**
 * Render doctor results as JSON for CI.
 */
export function reportJson(results: CheckResult[]): string {
  return JSON.stringify({ results }, null, 2);
}
