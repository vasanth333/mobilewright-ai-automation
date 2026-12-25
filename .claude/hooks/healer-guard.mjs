#!/usr/bin/env node
// PreToolUse guard for the Healer agent (SPEC §13, D16, D33).
// Edits: only src/screens, src/components and src/flows. Bash: a short allowlist of exact commands and
// arguments (tests, lint, typecheck, read-only git); everything else is blocked. MCP: only tools that read
// or drive the screen; nothing that writes files, installs or clears apps, or uses remote devices.
// Exit code 2 blocks the call and shows the reason to the agent.
import { readFileSync } from 'node:fs';
import { relative, resolve } from 'node:path';
import process from 'node:process';

const input = JSON.parse(readFileSync(0, 'utf8'));
const tool = input.tool_name;
const args = input.tool_input ?? {};
const root = process.env.CLAUDE_PROJECT_DIR ?? input.cwd ?? process.cwd();

function block(reason) {
  process.stderr.write(`Healer guard: ${reason} (SPEC §13, D16).\n`);
  process.exit(2);
}

const editableDirs = ['src/screens/', 'src/components/', 'src/flows/'];

if (['Edit', 'Write', 'NotebookEdit'].includes(tool)) {
  const path = relative(root, resolve(root, args.file_path ?? args.notebook_path ?? ''));
  if (!editableDirs.some((dir) => path.startsWith(dir))) {
    block(`may not change ${path}; only ${editableDirs.join(', ')}. Propose other changes in the report`);
  }
}

// Splits a command into words and "|" separators. Quotes group words; nothing is expanded.
function tokenize(command) {
  const tokens = [];
  let word = null;
  let quote = null;
  for (const char of command) {
    if (quote) {
      if (char === quote) quote = null;
      else word += char;
    } else if (char === "'" || char === '"') {
      quote = char;
      word ??= '';
    } else if (char === ' ') {
      if (word !== null) tokens.push(word);
      word = null;
    } else if (char === '|') {
      if (word !== null) tokens.push(word);
      word = null;
      tokens.push('|');
    } else {
      word = (word ?? '') + char;
    }
  }
  if (quote) block('unbalanced quotes');
  if (word !== null) tokens.push(word);
  return tokens;
}

// Arguments each command may take. Anything not listed is blocked.
const specPath = /^tests\/(?!.*\.\.)[\w/.-]+(:\d+)?$/;
const runFlag = /^--(retries|repeat-each)=\d+$|^--reporter=(list|line)$|^--workers=1$/;
const gitArg =
  /^(--stat|--name-only|--name-status|--oneline|--short|--porcelain|--cached|--staged|--no-color|--|-n\d+|-\d+)$/;
const gitRef = /^[\w/.:@^~-]+$/;

function checkMain([command, ...rest]) {
  const words = [command, ...rest];
  if (command === 'npm') {
    const [run, ...more] = rest;
    const quiet = more[0] === '-s' ? more.slice(1) : more;
    const [script, dashes, ...extra] = quiet;
    if (run !== 'run') return false;
    if (['lint', 'typecheck', 'clean:results', 'test:health'].includes(script)) return quiet.length === 1;
    if (['run:android', 'run:ios'].includes(script)) {
      if (quiet.length === 1) return true;
      return dashes === '--' && extra.every((arg) => specPath.test(arg) || runFlag.test(arg));
    }
    return false;
  }
  if (command === 'git' && ['status', 'diff', 'log', 'show'].includes(rest[0])) {
    return rest.slice(1).every((arg) => gitArg.test(arg) || (!arg.startsWith('-') && gitRef.test(arg)));
  }
  return words.length === 0;
}

// Filters that only read stdin and print. sort and uniq are not here: both can write a file.
function checkFilter([command, ...rest]) {
  if (command === 'grep') return true;
  if (['tail', 'head'].includes(command)) return rest.every((arg) => /^-n?\d+$|^-n$|^\d+$/.test(arg));
  if (command === 'wc') return rest.every((arg) => /^-[lwc]$/.test(arg));
  return false;
}

if (tool === 'Bash') {
  const command = String(args.command ?? '').trim();
  // Words, spaces, quotes and pipes only: no ;, &, redirection, substitution, variables, escapes or newlines.
  if (/[;&<>`$\\\n\r]/.test(command)) {
    block('one plain command per call, without ;, &&, redirection, substitution, variables or escapes');
  }
  const tokens = tokenize(command);
  const parts = [[]];
  for (const token of tokens) {
    if (token === '|') parts.push([]);
    else parts.at(-1).push(token);
  }
  const [main, ...filters] = parts;
  if (main.length === 0 || !checkMain(main)) {
    block(`may not run "${main.join(' ')}"; only tests, lint, typecheck and read-only git, with known arguments`);
  }
  if (!filters.every((filter) => filter.length > 0 && checkFilter(filter))) {
    block('pipes may only go to grep, tail, head or wc');
  }
}

// The same MCP tools as the `tools` list in healer.md, which already withholds the rest; this is a second check.
// Not allowed: batches, saving screenshots, logs or recordings to a file, installing, uninstalling or clearing apps,
// remote devices, location, orientation, folding, clipboard.
const allowedMcp = new Set([
  'mobile_list_available_devices',
  'mobile_list_apps',
  'mobile_get_foreground_app',
  'mobile_launch_app',
  'mobile_terminate_app',
  'mobile_get_screen_size',
  'mobile_get_orientation',
  'mobile_list_elements_on_screen',
  'mobile_take_screenshot',
  'mobile_click_on_screen_at_coordinates',
  'mobile_double_tap_on_screen',
  'mobile_long_press_on_screen_at_coordinates',
  'mobile_drag_on_screen',
  'mobile_swipe_on_screen',
  'mobile_press_button',
  'mobile_type_keys',
  'mobile_fill_text',
  'mobile_list_crashes',
  'mobile_get_crash',
]);

if (tool.startsWith('mcp__mobilewright__')) {
  const name = tool.slice('mcp__mobilewright__'.length);
  // mobile_batch_commands is not allowed: its steps could run any tool.
  if (!allowedMcp.has(name)) block(`may not use ${name}; only tools that read or drive the screen`);
  // None of the allowed tools takes a file path today; block one if a new version adds it.
  if (['saveTo', 'output', 'path'].some((key) => key in args)) block(`may not write files with ${name}`);
}

process.exit(0);
