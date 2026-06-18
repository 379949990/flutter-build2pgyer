import { statSync, existsSync, globSync } from 'node:fs';
import { resolve } from 'node:path';
import { run } from './exec.js';

export interface ArtifactInfo {
  platform: 'android' | 'ios';
  type: 'apk' | 'aab' | 'ipa';
  path: string;
  sizeBytes: number;
  sizeHuman: string;
  mtime: string;
}

export interface BuildReport {
  flavor: 'dev' | 'prod';
  target: string;
  version: string;
  gitSha: string;
  startTime: string;
  durationMs: number;
  artifacts: ArtifactInfo[];
  pgyerUrl?: string;
  success: boolean;
}

async function getProjectVersion(): Promise<string> {
  const p = resolve(process.cwd(), 'pubspec.yaml');
  if (!existsSync(p)) return 'unknown';
  try {
    const { stdout } = await run('grep', ['-m1', '^version:', p]);
    return stdout.split(':')[1]?.trim() ?? 'unknown';
  } catch { return 'unknown'; }
}

async function getGitSha(): Promise<string> {
  try { const { stdout } = await run('git', ['rev-parse', '--short', 'HEAD']); return stdout.trim(); } catch { return 'unknown'; }
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function formatTime(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

export function scanPlatform(dir: string, platform: 'android' | 'ios', type: 'apk' | 'aab' | 'ipa'): ArtifactInfo[] {
  const absDir = resolve(process.cwd(), dir);
  if (!existsSync(absDir)) return [];
  const results: ArtifactInfo[] = [];
  const pattern = type === 'apk' ? '**/app-release.apk' : type === 'aab' ? '**/*.aab' : '**/*.ipa';
  try {
    const files = globSync(pattern, { cwd: absDir });
    for (const file of files) {
      const fp = resolve(absDir, file);
      const s = statSync(fp);
      results.push({ platform, type, path: fp, sizeBytes: s.size, sizeHuman: formatBytes(s.size), mtime: formatTime(s.mtime) });
    }
  } catch { /* */ }
  return results;
}

export async function generateReport(flavor: 'dev' | 'prod', target: string, startTime: Date): Promise<BuildReport> {
  const version = await getProjectVersion();
  const gitSha = await getGitSha();
  const endTime = new Date();
  const artifacts: ArtifactInfo[] = [];
  if (target === 'all' || target === 'apk') artifacts.push(...scanPlatform('build/app/outputs/flutter-apk', 'android', 'apk'));
  if (target === 'all' || target === 'appbundle') artifacts.push(...scanPlatform('build/app/outputs/bundle/release', 'android', 'aab'));
  if (target === 'all' || target === 'ipa') artifacts.push(...scanPlatform('build/ios/ipa', 'ios', 'ipa'));
  return { flavor, target, version, gitSha, startTime: startTime.toISOString(), durationMs: endTime.getTime() - startTime.getTime(), artifacts, success: true };
}

/** Per-platform artifact section */
export function formatPlatformSection(label: string, artifacts: ArtifactInfo[]): string {
  if (artifacts.length === 0) return `\n✅ ${label}\n    📦 Artifacts: none`;
  const lines: string[] = [`\n✅ ${label}`, '    📦 Artifacts:'];
  for (const a of artifacts) {
    lines.push(`         - ${a.platform.padEnd(8)} ${a.type.padEnd(5)} ${a.sizeHuman.padEnd(10)} ${a.mtime}  ${a.path}`);
  }
  return lines.join('\n');
}

/** Final summary box */
export function formatSummary(report: BuildReport): string {
  const dur = (report.durationMs / 1000).toFixed(1);
  return [
    '',
    '┌─────────────────────────────────────────┐',
    '│           Build Summary                  │',
    '├─────────────────────────────────────────┤',
    `│  Flavor    ${report.flavor.padEnd(31)}│`,
    `│  Target    ${report.target.padEnd(31)}│`,
    `│  Version   ${report.version.padEnd(31)}│`,
    `│  Git SHA   ${report.gitSha.padEnd(31)}│`,
    `│  Duration  ${(dur + 's').padEnd(31)}│`,
    '└─────────────────────────────────────────┘',
  ].join('\n');
}
