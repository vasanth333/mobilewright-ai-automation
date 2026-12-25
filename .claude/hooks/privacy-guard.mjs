#!/usr/bin/env node
// Privacy guard for every session and subagent (SPEC D39).
// PreToolUse: blocks reading or printing .env files (.env.example is allowed), and blocks Mobilewright
// screenshots unless APP_ENV is "qa". PostToolUse on Bash and Mobilewright MCP: masks .env values,
// emails, card numbers and phone numbers in the output Claude sees, via updatedToolOutput.
// It never prints or logs a real value: block messages name only the file or tool.
import { readdirSync, readFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import process from 'node:process';

const input = JSON.parse(readFileSync(0, 'utf8'));
const tool = input.tool_name ?? '';
const args = input.tool_input ?? {};
const root = process.env.CLAUDE_PROJECT_DIR ?? input.cwd ?? process.cwd();

const isEnvFile = (name) => /^\.env(\..+)?$/.test(name) && name !== '.env.example';
// A .env name in a shell command: `.env`, `.env.local`, `../.env`, not `.env.example`.
const ENV_IN_COMMAND = /(^|[\s'"=/<>|;&(])\.env(\.[\w.-]+)?(?=$|[\s'"|;&)>])/g;
const SCREENSHOT_TOOLS = new Set([
  'mcp__mobilewright__mobile_take_screenshot',
  'mcp__mobilewright__mobile_save_screenshot',
]);

function deny(reason) {
  process.stdout.write(
    JSON.stringify({
      hookSpecificOutput: {
        hookEventName: 'PreToolUse',
        permissionDecision: 'deny',
        permissionDecisionReason: `Privacy guard: ${reason} (SPEC D39).`,
      },
    }),
  );
  process.exit(0);
}

function preToolUse() {
  if (tool === 'Read' && isEnvFile(basename(args.file_path ?? ''))) {
    deny(
      `${basename(args.file_path)} holds real credentials and must not be read; use .env.example for the variable names`,
    );
  }
  if (tool === 'Grep' && [args.path, args.glob].some((p) => p && isEnvFile(basename(p)))) {
    deny('searching .env files would print real credentials; search .env.example instead');
  }
  if (tool === 'Bash') {
    const hits = [...(args.command ?? '').matchAll(ENV_IN_COMMAND)].filter((m) => m[2] !== '.example');
    if (hits.length > 0) {
      deny('this command touches a .env file, which could print real credentials; use .env.example instead');
    }
  }
  if (SCREENSHOT_TOOLS.has(tool) && process.env.APP_ENV !== 'qa') {
    deny(
      `screenshots are allowed only when APP_ENV is "qa" (it is "${process.env.APP_ENV ?? 'unset'}"); outside qa the screen can show real customer data`,
    );
  }
}

// Values of KEY=VALUE lines in .env files. Short values (under 6 characters) are skipped: "qa", "true"
// and port numbers would otherwise mask ordinary output.
function envSecrets() {
  const values = new Set();
  for (const name of readdirSync(root).filter(isEnvFile)) {
    for (const line of readFileSync(join(root, name), 'utf8').split('\n')) {
      const match = /^\s*(?:export\s+)?[\w.-]+\s*=\s*(.*)$/.exec(line);
      const value = match?.[1].trim().replace(/^(['"])(.*)\1$/, '$2');
      if (value && value.length >= 6 && !value.startsWith('#')) values.add(value);
    }
  }
  return [...values].sort((a, b) => b.length - a.length);
}

function luhn(digits) {
  let sum = 0;
  for (let i = 0; i < digits.length; i++) {
    let d = Number(digits[digits.length - 1 - i]);
    if (i % 2 === 1) d = d * 2 > 9 ? d * 2 - 9 : d * 2;
    sum += d;
  }
  return sum % 10 === 0;
}

// Card: 13-19 digits starting 2-6 (Visa, Mastercard, Amex, Discover), optional space or dash groups,
// Luhn-valid. Leading 1 is excluded so millisecond timestamps stay.
const CARD = /(?<![\d.])[2-6]\d{3}(?:[ -]?\d){9,15}(?![\d.])/g;
// Phone: needs a leading + or separated groups, and 10-15 digits in total, so coordinates, prices,
// dates and IP addresses stay.
const PHONE = /(?<![\w.])(?:\+\d{1,3}[ .-]?)?(?:\(\d{2,4}\)[ .-]?|\d{2,4}[ .-])\d{3,4}[ .-]\d{3,4}(?![\w.])/g;
const EMAIL = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g;

function mask(text, secrets) {
  let out = text;
  for (const secret of secrets) out = out.split(secret).join('[SECRET]');
  out = out.replace(EMAIL, '[EMAIL]');
  out = out.replace(CARD, (m) => (luhn(m.replace(/\D/g, '')) ? '[CARD]' : m));
  out = out.replace(PHONE, (m) => {
    const n = m.replace(/\D/g, '').length;
    return n >= 10 && n <= 15 ? '[PHONE]' : m;
  });
  return out;
}

// Masks every string in the tool result and keeps its shape. Image data is left alone.
function maskDeep(value, secrets) {
  if (typeof value === 'string') return mask(value, secrets);
  if (Array.isArray(value)) return value.map((v) => maskDeep(v, secrets));
  if (value && typeof value === 'object') {
    if (value.type === 'image') return value;
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, maskDeep(v, secrets)]));
  }
  return value;
}

function postToolUse() {
  if (tool !== 'Bash' && !tool.startsWith('mcp__mobilewright__')) return;
  const original = input.tool_response;
  const masked = maskDeep(original, envSecrets());
  if (JSON.stringify(masked) === JSON.stringify(original)) return;
  process.stdout.write(
    JSON.stringify({ hookSpecificOutput: { hookEventName: 'PostToolUse', updatedToolOutput: masked } }),
  );
}

if (input.hook_event_name === 'PreToolUse') preToolUse();
if (input.hook_event_name === 'PostToolUse') postToolUse();
