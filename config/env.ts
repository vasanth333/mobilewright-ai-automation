// APP_ENV and EXECUTION for this run (SPEC §7, D13). Missing or unknown values stop the run; there is no fallback.

export type AppEnv = 'dev' | 'qa' | 'staging' | 'prod';
export type Execution = 'local' | 'saucelabs';

const APP_ENVS: readonly AppEnv[] = ['dev', 'qa', 'staging', 'prod'];
const READY_APP_ENVS: readonly AppEnv[] = ['qa'];
const EXECUTIONS: readonly Execution[] = ['local', 'saucelabs'];

function readSetting<T extends string>(name: string, allowed: readonly T[]): T {
  const value = process.env[name];
  if (!value) {
    throw new Error(
      `${name} is not set. Run tests through an npm script (e.g. "npm run test:android"), or set ${name} to one of: ${allowed.join(', ')}.`,
    );
  }
  if (!allowed.includes(value as T)) {
    throw new Error(`${name}="${value}" is not valid. Use one of: ${allowed.join(', ')}.`);
  }
  return value as T;
}

export const appEnv = readSetting('APP_ENV', APP_ENVS);
if (!READY_APP_ENVS.includes(appEnv)) {
  throw new Error(`APP_ENV="${appEnv}" has no app build yet. Ready: ${READY_APP_ENVS.join(', ')} (SPEC §7).`);
}

export const execution = readSetting('EXECUTION', EXECUTIONS);
if (execution === 'saucelabs') {
  throw new Error('EXECUTION="saucelabs" is not implemented yet (SPEC D1).');
}
