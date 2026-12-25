#!/usr/bin/env node
// PreToolUse guard for files no agent may change (SPEC §13, D16, D40).
// Main session: asks the user before an edit or a shell write to a protected path, so approved changes
// still go through. Subagents: denies, because D16 says no agent changes these files.
// Bash is checked by name: a command that names a protected path and writes (redirect, sed -i, tee, mv,
// cp, rm, git restore/checkout, prettier --write), or that installs packages, is treated as an edit.
import { readFileSync } from 'node:fs';
import { relative, resolve } from 'node:path';
import process from 'node:process';

const input = JSON.parse(readFileSync(0, 'utf8'));
const tool = input.tool_name ?? '';
const args = input.tool_input ?? {};
const root = process.env.CLAUDE_PROJECT_DIR ?? input.cwd ?? process.cwd();
const inSubagent = Boolean(input.agent_type ?? input.agent_id);

// Folders end with "/"; everything else is an exact file. The guards and settings are protected too,
// so a session cannot switch a guard off without the user seeing it.
const PROTECTED = [
  'config/',
  'src/fixtures/',
  'src/platform/',
  'mobilewright.config.ts',
  'package.json',
  'package-lock.json',
  'tsconfig.json',
  'eslint.config.js',
  'CLAUDE.md',
  'SPEC.md',
  '.claude/settings.json',
  '.claude/hooks/',
];

const isProtected = (path) => PROTECTED.some((p) => (p.endsWith('/') ? path.startsWith(p) : path === p));

function decide(target) {
  const reason = inSubagent
    ? `${target} is protected: no agent changes it (SPEC §13, D16). Report the change you need to the user instead.`
    : `${target} is protected (SPEC §13, D16, D40). Approve only if you asked for this change.`;
  process.stdout.write(
    JSON.stringify({
      hookSpecificOutput: {
        hookEventName: 'PreToolUse',
        permissionDecision: inSubagent ? 'deny' : 'ask',
        permissionDecisionReason: `Protected-files guard: ${reason}`,
      },
    }),
  );
  process.exit(0);
}

if (['Edit', 'Write', 'MultiEdit', 'NotebookEdit'].includes(tool)) {
  const path = relative(root, resolve(root, args.file_path ?? args.notebook_path ?? ''));
  if (isProtected(path)) decide(path);
}

if (tool === 'Bash') {
  const command = args.command ?? '';
  if (/\bnpm\s+(install|i|add|uninstall|remove|rm|update|up)\b/.test(command)) {
    decide('package.json and package-lock.json (npm install/uninstall/update)');
  }
  const writes = /(>>?|\bsed\s+-i|\bperl\s+-i|\btee\b|\bmv\b|\bcp\b|\brm\b|\bgit\s+(restore|checkout)\b|--write\b)/;
  if (writes.test(command)) {
    const named = command
      .split(/[\s'"=<>|;&()]+/)
      .map((word) => relative(root, resolve(root, word)))
      .find(isProtected);
    if (named) decide(named);
  }
}
