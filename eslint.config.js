// Lint rules (SPEC D21): catch missing awaits, test.only, and test/expect imported from the wrong place.
import js from '@eslint/js';
import { defineConfig } from 'eslint/config';
import prettier from 'eslint-config-prettier/flat';
import playwright from 'eslint-plugin-playwright';
import tseslint from 'typescript-eslint';

const noMobilewrightTest = {
  name: '@mobilewright/test',
  message: 'Import test and expect from src/fixtures (SPEC §9).',
};
// A test importing from here would silently lose the Mobilewright fixtures.
const noPlaywrightTest = {
  name: '@playwright/test',
  message:
    'Import test and expect from src/fixtures. Only src/flows may use @playwright/test, for test.step (SPEC D21).',
  allowTypeImports: true,
};
// No sleeps (wait-strategy skill): wait for what the user sees instead.
const noSleepImports = [
  {
    name: '@mobilewright/core',
    importNames: ['sleep'],
    message: 'No sleeps. Wait for what the user sees (wait-strategy skill).',
  },
  { name: 'timers/promises', message: 'No sleeps. Wait for what the user sees (wait-strategy skill).' },
  { name: 'node:timers/promises', message: 'No sleeps. Wait for what the user sees (wait-strategy skill).' },
];
const restrictImports = (...paths) => ['error', { paths: [...paths, ...noSleepImports] }];

// Locator and wait rules (locator-strategy, wait-strategy skills). One list per scope, because a later no-restricted-syntax replaces an earlier one.
const noSleep = [
  {
    selector: 'CallExpression[callee.name=/^(setTimeout|setInterval|sleep)$/]',
    message: 'No sleeps. Wait for what the user sees (wait-strategy skill).',
  },
  {
    selector: 'CallExpression[callee.property.name=/^(setTimeout|setInterval|sleep|waitForTimeout)$/]',
    message: 'No sleeps. Wait for what the user sees (wait-strategy skill).',
  },
];
// These read the state once and never wait, so a decision based on them races the UI.
const noReadOnceState = {
  selector:
    'CallExpression[callee.property.name=/^(isVisible|isEnabled|isFocused|isChecked|isSelected|exists|count)$/]',
  message:
    'Reads once and does not wait. Use expect(...).toBeVisible() / toHaveCount() or waitFor() (wait-strategy skill).',
};
const noGetBy = {
  selector: 'CallExpression[callee.property.name=/^getBy/]',
  message: 'Locators live in src/screens and src/components, built on byId() (locator-strategy skill).',
};

// An eslint-disable comment must say why after "--" (like eslint-comments/require-description, without the dependency).
const disableNeedsReason = {
  meta: { type: 'suggestion', messages: { missing: 'Give a reason after "--" in this eslint-disable comment.' } },
  create(context) {
    return {
      Program() {
        for (const comment of context.sourceCode.getAllComments()) {
          if (/^\s*eslint-disable/.test(comment.value) && !/\s--\s*\S/.test(comment.value)) {
            context.report({ loc: comment.loc, messageId: 'missing' });
          }
        }
      },
    };
  },
};

export default defineConfig([
  {
    ignores: [
      'node_modules/',
      'apps/',
      'allure-results/',
      'allure-report/',
      'results/',
      'test-results/',
      'mobilewright-report/',
    ],
  },
  js.configs.recommended,
  tseslint.configs.recommendedTypeChecked,
  {
    languageOptions: {
      parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname },
    },
    rules: {
      '@typescript-eslint/no-floating-promises': 'error',
      '@typescript-eslint/no-restricted-imports': restrictImports(noMobilewrightTest, noPlaywrightTest),
    },
  },
  {
    // Fixtures extend Mobilewright's test.
    files: ['src/fixtures/**'],
    rules: { '@typescript-eslint/no-restricted-imports': restrictImports(noPlaywrightTest) },
  },
  {
    // Flows take test.step from @playwright/test.
    files: ['src/flows/**'],
    rules: { '@typescript-eslint/no-restricted-imports': restrictImports(noMobilewrightTest) },
  },
  {
    files: ['tests/**'],
    extends: [playwright.configs['flat/recommended']],
    rules: { 'playwright/no-focused-test': 'error' },
  },
  {
    plugins: { local: { rules: { 'disable-needs-reason': disableNeedsReason } } },
    rules: { 'local/disable-needs-reason': 'error' },
  },
  {
    files: ['src/**', 'tests/**'],
    // The same plugin object as flat/recommended uses for tests/, or ESLint refuses to load it twice.
    plugins: { playwright: playwright.configs['flat/recommended'].plugins.playwright },
    rules: {
      'no-restricted-syntax': ['error', ...noSleep, noReadOnceState],
      // Allowed only with a disable comment that gives the reason (local/disable-needs-reason).
      'playwright/no-nth-methods': 'error',
    },
  },
  {
    // Only src/platform, src/screens and src/components may call getBy*.
    files: ['tests/**', 'src/flows/**', 'src/fixtures/**', 'src/data/**'],
    rules: { 'no-restricted-syntax': ['error', ...noSleep, noReadOnceState, noGetBy] },
  },
  {
    files: ['**/*.js', '**/*.mjs'],
    extends: [tseslint.configs.disableTypeChecked],
  },
  prettier,
]);
