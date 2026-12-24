// Builds a test's tags and annotations from plain fields (SPEC §11).
// allure-playwright turns `allure.label.<name>` annotations into report labels and reads `description` as is;
// any other annotation type would only show up as a step.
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
      { type: 'allure.label.requirement', description: id },
      { type: 'allure.label.feature', description: feature },
      { type: 'allure.label.severity', description: severity },
      { type: 'description', description },
    ],
  };
}
