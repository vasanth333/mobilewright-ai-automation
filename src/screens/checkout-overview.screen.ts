import type { Locator } from 'mobilewright';
import type { ById } from '../platform/by-id';

/** Checkout step 2: order overview with totals. */
export class CheckoutOverviewScreen {
  readonly content: Locator;
  /** The "Item total: $..." line; it has no ID, so it is found by its text. */
  readonly itemTotal: Locator;
  readonly finishButton: Locator;

  constructor(byId: ById) {
    this.content = byId('test-CHECKOUT: OVERVIEW');
    this.itemTotal = this.content.getByText(/^Item total:/);
    this.finishButton = byId('test-FINISH', this.content);
  }

  /** Waits until the overview is showing. */
  async waitUntilShown(): Promise<void> {
    await this.content.waitFor({ state: 'visible' });
  }
}
