import type { Locator } from 'mobilewright';
import type { ById } from '../platform/by-id';

/** Cart screen ("YOUR CART"). */
export class CartScreen {
  readonly content: Locator;
  readonly checkoutButton: Locator;

  constructor(byId: ById) {
    this.content = byId('test-Cart Content');
    this.checkoutButton = byId('test-CHECKOUT', this.content);
  }

  /** Waits until the Cart screen is showing. */
  async waitUntilShown(): Promise<void> {
    await this.content.waitFor({ state: 'visible' });
  }
}
