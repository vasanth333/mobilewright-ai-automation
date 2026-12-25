#!/usr/bin/env node
// PostToolUse: lint each .ts file in src/ or tests/ right after it is edited (SPEC D32, D38).
// Sleeps, getBy* outside screens, nth() and missing awaits show up at the edit that made them,
// not at the end of a run. Exit code 2 shows the ESLint output to Claude; the edit itself stays.
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import process from 'node:process';

const input = JSON.parse(readFileSync(0, 'utf8'));
const root = process.env.CLAUDE_PROJECT_DIR ?? input.cwd ?? process.cwd();
const path = relative(root, resolve(root, input.tool_input?.file_path ?? ''));

if (!/^(src|tests)\/.+\.ts$/.test(path) || !existsSync(join(root, path))) {
  process.exit(0);
}

try {
  execFileSync(join(root, 'node_modules/.bin/eslint'), ['--max-warnings=0', path], {
    cwd: root,
    stdio: 'pipe',
  });
} catch (error) {
  const output = `${error.stdout ?? ''}${error.stderr ?? ''}`.trim();
  process.stderr.write(`Lint on edit: ESLint failed for ${path}. Fix it before going on.\n${output}\n`);
  process.exit(2);
}
