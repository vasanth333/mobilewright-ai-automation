import type { Locator } from 'mobilewright';
import type { ById } from '../platform/by-id';

/** Checkout complete: the order confirmation. */
export class CheckoutCompleteScreen {
  readonly content: Locator;
  /** The confirmation heading; it has no ID. The app spells it "THANK YOU FOR YOU ORDER". */
  readonly thankYouMessage: Locator;

  constructor(byId: ById) {
    this.content = byId('test-CHECKOUT: COMPLETE!');
    this.thankYouMessage = this.content.getByText(/^THANK YOU FOR YOU/);
  }

  /** Waits until the order confirmation is showing. */
  async waitUntilShown(): Promise<void> {
    await this.content.waitFor({ state: 'visible' });
  }
}
