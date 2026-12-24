import type { Locator } from 'mobilewright';
import type { ById } from '../platform/by-id';

/** Header shown on every screen after login. */
export class Header {
  readonly cartButton: Locator;

  constructor(byId: ById) {
    // Every stacked screen has its own header at the same place, so the first match is the one on top.
    this.cartButton = byId('test-Cart');
  }
}
