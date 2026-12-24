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
const restrictImports = (...paths) => ['error', { paths }];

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
    files: ['**/*.js'],
    extends: [tseslint.configs.disableTypeChecked],
  },
  prettier,
]);
