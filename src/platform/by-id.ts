// The only code that knows how element IDs differ by platform (SPEC §3, §8).
// Android puts `test-...` in the accessibility label, iOS in the accessibility identifier.
import type { Locator, Screen } from 'mobilewright';

export type Platform = 'android' | 'ios';
export type ById = (id: string) => Locator;

export function byIdFor(screen: Screen, platform: Platform): ById {
  return platform === 'android' ? (id) => screen.getByLabel(id) : (id) => screen.getByTestId(id);
}
