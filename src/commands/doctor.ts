import { checkFvm, checkFlutter, checkJavaHome, checkAndroidHome, checkXcode, checkSigning, checkEnvFile, checkProdApi, checkConfigFile, checkPgyerKey } from '../doctor/checks.js';
import { reportText, reportJson } from '../doctor/reporters.js';

export async function runDoctor(options: { json?: boolean }): Promise<void> {
  const results = await Promise.all([
    checkFvm(),
    checkFlutter(),
    checkJavaHome(),
    checkAndroidHome(),
    checkXcode(),
    checkSigning(),
    checkEnvFile('env/dev.json'),
    checkEnvFile('env/prod.json'),
    checkProdApi('env/prod.json'),
    checkConfigFile(),
    checkPgyerKey(),
  ]);

  if (options.json) {
    console.log(reportJson(results));
  } else {
    console.log(reportText(results));
  }

  const hasFailures = results.some((r) => r.status === 'fail');
  if (hasFailures) {
    process.exitCode = 2;
  }
}
