import type { Locator } from 'mobilewright';
import type { ById } from '../platform/by-id';

/** Checkout step 1: customer information. */
export class CheckoutInfoScreen {
  readonly content: Locator;
  readonly firstNameInput: Locator;
  readonly lastNameInput: Locator;
  readonly postalCodeInput: Locator;
  readonly continueButton: Locator;

  constructor(byId: ById) {
    this.content = byId('test-Checkout: Your Info');
    this.firstNameInput = byId('test-First Name', this.content);
    this.lastNameInput = byId('test-Last Name', this.content);
    this.postalCodeInput = byId('test-Zip/Postal Code', this.content);
    this.continueButton = byId('test-CONTINUE', this.content);
  }

  /** Waits until the information form is showing. */
  async waitUntilShown(): Promise<void> {
    await this.content.waitFor({ state: 'visible' });
  }
}
