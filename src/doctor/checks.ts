import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { platform } from 'node:os';
import { run } from '../utils/exec.js';
import { findConfigFile } from '../utils/find.js';

export interface CheckResult {
  name: string;
  status: 'pass' | 'fail' | 'warn';
  message: string;
}

/**
 * Check if a command is available in PATH.
 */
async function commandExists(cmd: string): Promise<boolean> {
  try {
    const whichCmd = platform() === 'win32' ? 'where' : 'which';
    await run(whichCmd, [cmd]);
    return true;
  } catch {
    return false;
  }
}

export async function checkFvm(): Promise<CheckResult> {
  const available = await commandExists('fvm');
  return {
    name: 'fvm',
    status: available ? 'pass' : 'warn',
    message: available ? 'fvm available' : 'fvm not found — install FVM for version management',
  };
}

export async function checkFlutter(): Promise<CheckResult> {
  try {
    const result = await run('flutter', ['--version']);
    const match = result.stdout.match(/Flutter\s+([\d.]+)/);
    const version = match?.[1] ?? 'unknown';
    return { name: 'flutter', status: 'pass', message: `flutter ${version}` };
  } catch {
    return { name: 'flutter', status: 'fail', message: 'flutter not found in PATH' };
  }
}

export function checkJavaHome(): CheckResult {
  const javaHome = process.env.JAVA_HOME;
  return {
    name: 'JAVA_HOME',
    status: javaHome ? 'pass' : 'warn',
    message: javaHome ?? 'JAVA_HOME not set — may affect Android builds',
  };
}

export function checkAndroidHome(): CheckResult {
  const androidHome = process.env.ANDROID_HOME ?? process.env.ANDROID_SDK_ROOT;
  return {
    name: 'ANDROID_HOME',
    status: androidHome ? 'pass' : 'warn',
    message: androidHome ?? 'ANDROID_HOME not set — may affect Android builds',
  };
}

export function checkXcode(): CheckResult {
  if (platform() !== 'darwin') {
    return { name: 'Xcode', status: 'warn', message: 'not macOS — Xcode not applicable' };
  }
  return existsSync('/usr/bin/xcodebuild')
    ? { name: 'Xcode', status: 'pass', message: 'Xcode available' }
    : { name: 'Xcode', status: 'fail', message: 'Xcode not found — iOS builds will fail' };
}

export function checkSigning(): CheckResult {
  const signPath = resolve(process.cwd(), 'android', 'signing');
  if (existsSync(signPath)) {
    return { name: 'Android signing', status: 'pass', message: 'signing directory found' };
  }
  return { name: 'Android signing', status: 'warn', message: 'android/signing/ not found — release builds may fail' };
}

export function checkEnvFile(envPath: string): CheckResult {
  const absPath = resolve(process.cwd(), envPath);
  if (existsSync(absPath)) {
    return { name: `env: ${envPath}`, status: 'pass', message: `found: ${envPath}` };
  }
  return { name: `env: ${envPath}`, status: 'fail', message: `${envPath} not found` };
}

export function checkProdApi(envPath: string): CheckResult {
  const absPath = resolve(process.cwd(), envPath);
  if (!existsSync(absPath)) {
    return { name: 'prod API', status: 'fail', message: `${envPath} not found` };
  }
  try {
    const data = JSON.parse(readFileSync(absPath, 'utf-8'));
    const url = String(data?.API_BASE_URL ?? '');
    return url
      ? { name: 'prod API', status: 'pass', message: `API_BASE_URL: ${url}` }
      : { name: 'prod API', status: 'fail', message: 'API_BASE_URL is empty in prod env' };
  } catch {
    return { name: 'prod API', status: 'fail', message: `Cannot parse ${envPath}` };
  }
}

export function checkConfigFile(): CheckResult {
  const path = findConfigFile(process.cwd());
  return path
    ? { name: 'build2pgyer.json', status: 'pass', message: `found: ${path}` }
    : { name: 'build2pgyer.json', status: 'warn', message: 'not found — defaults will be used (run init to create)' };
}

export function checkPgyerKey(): CheckResult {
  const key = process.env.PGYER_API_KEY;
  return key
    ? { name: 'PGYER_API_KEY', status: 'pass', message: 'set' }
    : { name: 'PGYER_API_KEY', status: 'warn', message: 'not set — upload will fail without it' };
}
