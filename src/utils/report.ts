import { statSync, existsSync, globSync } from 'node:fs';
import { resolve } from 'node:path';
import { run } from './exec.js';

export interface ArtifactInfo {
  platform: 'android' | 'ios';
  type: 'apk' | 'aab' | 'ipa';
  path: string;
  sizeBytes: number;
  sizeHuman: string;
  mtime: string;       // ISO timestamp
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
  const pubspecPath = resolve(process.cwd(), 'pubspec.yaml');
  if (!existsSync(pubspecPath)) return 'unknown';
  try {
    const { stdout } = await run('grep', ['-m1', '^version:', pubspecPath]);
    return stdout.split(':')[1]?.trim() ?? 'unknown';
  } catch { return 'unknown'; }
}

async function getGitSha(): Promise<string> {
  try {
    const { stdout } = await run('git', ['rev-parse', '--short', 'HEAD']);
    return stdout.trim();
  } catch { return 'unknown'; }
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function scanArtifacts(
  dir: string,
  platform: 'android' | 'ios',
  type: 'apk' | 'aab' | 'ipa',
): ArtifactInfo[] {
  const absDir = resolve(process.cwd(), dir);
  if (!existsSync(absDir)) return [];

  const results: ArtifactInfo[] = [];
  const pattern = type === 'apk' ? '**/*.apk' : type === 'aab' ? '**/*.aab' : '**/*.ipa';

  try {
    const files = globSync(pattern, { cwd: absDir });
    for (const file of files) {
      const filePath = resolve(absDir, file);
      const stat = statSync(filePath);
      results.push({
        platform,
        type,
        path: filePath,
        sizeBytes: stat.size,
        sizeHuman: formatBytes(stat.size),
        mtime: stat.mtime.toISOString(),
      });
    }
  } catch { /* */ }

  return results;
}

/**
 * Generate build report — only scans directories relevant to the given target.
 */
export async function generateReport(
  flavor: 'dev' | 'prod',
  target: string,
  startTime: Date,
): Promise<BuildReport> {
  const version = await getProjectVersion();
  const gitSha = await getGitSha();
  const endTime = new Date();

  const artifacts: ArtifactInfo[] = [];

  if (target === 'all' || target === 'apk') {
    artifacts.push(...scanArtifacts('build/app/outputs/flutter-apk', 'android', 'apk'));
  }
  if (target === 'all' || target === 'appbundle') {
    artifacts.push(...scanArtifacts('build/app/outputs/bundle/release', 'android', 'aab'));
  }
  if (target === 'all' || target === 'ipa') {
    artifacts.push(...scanArtifacts('build/ios/ipa', 'ios', 'ipa'));
  }

  return { flavor, target, version, gitSha, startTime: startTime.toISOString(), durationMs: endTime.getTime() - startTime.getTime(), artifacts, success: true };
}

export function formatReportText(report: BuildReport): string {
  const lines: string[] = [];
  lines.push('');
  lines.push('══════════════════════════════════════════');
  lines.push('  Build Summary');
  lines.push('══════════════════════════════════════════');
  lines.push(`  Flavor:    ${report.flavor}`);
  lines.push(`  Target:    ${report.target}`);
  lines.push(`  Version:   ${report.version}`);
  lines.push(`  Git SHA:   ${report.gitSha}`);
  lines.push(`  Duration:  ${(report.durationMs / 1000).toFixed(1)}s`);
  lines.push('');

  if (report.artifacts.length > 0) {
    lines.push('  Artifacts:');
    for (const a of report.artifacts) {
      const time = a.mtime.slice(11, 19); // HH:MM:SS
      lines.push(`    ${a.platform.padEnd(8)} ${a.type.padEnd(5)} ${a.sizeHuman.padEnd(10)} ${time}  ${a.path}`);
    }
  } else {
    lines.push('  Artifacts: none');
  }

  if (report.pgyerUrl) {
    lines.push('');
    lines.push(`  Pgyer:     ${report.pgyerUrl}`);
  }

  lines.push('══════════════════════════════════════════');
  return lines.join('\n');
}
