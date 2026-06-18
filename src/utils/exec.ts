import { execa, type Result, type Options as ExecaOptions } from 'execa';

export interface ExecResult {
  stdout: string;
  stderr: string;
  exitCode: number;
}

/**
 * Run a command via execa with sensible defaults.
 * By default, stdio is 'pipe' to capture output for listr2 visualization.
 */
export async function run(
  file: string,
  args: string[],
  opts: ExecaOptions = {},
): Promise<ExecResult> {
  const result = await execa(file, args, {
    stdio: 'pipe',
    reject: true,
    ...opts,
  });

  return {
    stdout: String(result.stdout ?? ''),
    stderr: String(result.stderr ?? ''),
    exitCode: result.exitCode ?? 0,
  };
}

/**
 * Run a command with stdout/stderr streamed to the parent process.
 */
export async function runStreaming(
  file: string,
  args: string[],
  opts: ExecaOptions = {},
): Promise<ExecResult> {
  const result = await execa(file, args, {
    stdio: 'inherit',
    reject: true,
    ...opts,
  });
  return {
    stdout: '',
    stderr: '',
    exitCode: result.exitCode ?? 0,
  };
}
