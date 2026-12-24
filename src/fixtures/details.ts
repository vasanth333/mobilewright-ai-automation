// Builds a test's tags and annotations from plain fields (SPEC §11).
// If Allure needs a different format (phase 1 step 4), only this file changes.
import type { TestDetails } from '@playwright/test';

export type Severity = 'blocker' | 'critical' | 'normal' | 'minor' | 'trivial';

export interface Details {
  /** Requirement ID, e.g. 'AUTH-01'. */
  id: string;
  feature: string;
  severity: Severity;
  description: string;
  /** Extra tags such as '@smoke'. Every test gets '@regression'. */
  tags?: `@${string}`[];
}

/** Turns plain test metadata into Playwright tags and annotations. */
export function details({ id, feature, severity, description, tags = [] }: Details): TestDetails {
  return {
    tag: ['@regression', ...tags],
    annotation: [
      { type: 'requirement', description: id },
      { type: 'feature', description: feature },
      { type: 'severity', description: severity },
      { type: 'description', description },
    ],
  };
}
