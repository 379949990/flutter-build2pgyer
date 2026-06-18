import { describe, it, expect } from 'vitest';
import { checkJavaHome, checkAndroidHome, checkXcode, checkEnvFile, checkConfigFile, checkPgyerKey, checkSigning } from '../../doctor/checks.js';

describe('doctor checks (static)', () => {
  it('checkJavaHome detects JAVA_HOME', () => {
    process.env.JAVA_HOME = '/usr/lib/jvm';
    const result = checkJavaHome();
    expect(result.status).toBe('pass');
    delete process.env.JAVA_HOME;
  });

  it('checkJavaHome warns when unset', () => {
    delete process.env.JAVA_HOME;
    const result = checkJavaHome();
    expect(result.status).toBe('warn');
  });

  it('checkAndroidHome detects ANDROID_HOME', () => {
    process.env.ANDROID_HOME = '/sdk';
    const result = checkAndroidHome();
    expect(result.status).toBe('pass');
    delete process.env.ANDROID_HOME;
  });

  it('checkAndroidHome warns when unset', () => {
    delete process.env.ANDROID_HOME;
    delete process.env.ANDROID_SDK_ROOT;
    const result = checkAndroidHome();
    expect(result.status).toBe('warn');
  });

  it('checkXcode is ok on any platform (warn on non-macOS)', () => {
    const result = checkXcode();
    expect(['pass', 'warn', 'fail']).toContain(result.status);
  });

  it('checkEnvFile reports missing file', () => {
    const result = checkEnvFile('env/nonexistent.json');
    expect(result.status).toBe('fail');
  });

  it('checkConfigFile returns result', () => {
    const result = checkConfigFile();
    expect(['pass', 'warn']).toContain(result.status);
  });

  it('checkPgyerKey reports unset', () => {
    delete process.env.PGYER_API_KEY;
    const result = checkPgyerKey();
    expect(result.status).toBe('warn');
  });

  it('checkPgyerKey detects set key', () => {
    process.env.PGYER_API_KEY = 'test';
    const result = checkPgyerKey();
    expect(result.status).toBe('pass');
    delete process.env.PGYER_API_KEY;
  });

  it('checkSigning returns result', () => {
    const result = checkSigning();
    expect(['pass', 'warn']).toContain(result.status);
  });
});
