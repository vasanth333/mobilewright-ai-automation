// The only code that knows how element IDs differ by platform (SPEC §3, §8).
// Android puts `test-...` in the accessibility label, iOS in the accessibility identifier.
import type { Locator, Screen } from 'mobilewright';

export type Platform = 'android' | 'ios';
/**
 * Finds an element by its `test-...` ID, optionally only inside `within`.
 * The app keeps earlier screens in the tree (SPEC §16), so screens search inside their own container.
 */
export type ById = (id: string, within?: Locator) => Locator;

export function byIdFor(screen: Screen, platform: Platform): ById {
  return (id, within) => {
    const scope = within ?? screen;
    return platform === 'android' ? scope.getByLabel(id) : scope.getByTestId(id);
  };
}
