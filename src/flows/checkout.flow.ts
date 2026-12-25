// test.step comes from @playwright/test: @mobilewright/test is imported only in src/fixtures (SPEC D21).
import { test } from '@playwright/test';
import { expect, type Screen } from 'mobilewright';
import type { Customer } from '../data/customers';
import type { CartScreen } from '../screens/cart.screen';
import type { CheckoutCompleteScreen } from '../screens/checkout-complete.screen';
import type { CheckoutInfoScreen } from '../screens/checkout-info.screen';
import type { CheckoutOverviewScreen } from '../screens/checkout-overview.screen';

export class CheckoutFlow {
  constructor(
    private readonly cartScreen: CartScreen,
    private readonly infoScreen: CheckoutInfoScreen,
    private readonly overviewScreen: CheckoutOverviewScreen,
    private readonly completeScreen: CheckoutCompleteScreen,
    private readonly screen: Screen,
  ) {}

  /** From the cart, opens the customer information form. */
  async startCheckout(): Promise<void> {
    await test.step('Start checkout', async () => {
      await this.cartScreen.checkoutButton.tap();
      await this.infoScreen.waitUntilShown();
    });
  }

  /** On the information form, submits the customer's details, ending on the overview. */
  async enterCustomerDetails(customer: Customer): Promise<void> {
    await test.step(`Enter details for ${customer.firstName} ${customer.lastName}`, async () => {
      // Tap, wait for focus, then fill, so text never lands in the previous field (see LoginFlow, SPEC §16).
      await this.infoScreen.firstNameInput.tap();
      await expect(this.infoScreen.firstNameInput).toBeFocused();
      await this.infoScreen.firstNameInput.fill(customer.firstName);
      await this.infoScreen.lastNameInput.tap();
      await expect(this.infoScreen.lastNameInput).toBeFocused();
      await this.infoScreen.lastNameInput.fill(customer.lastName);
      await this.infoScreen.postalCodeInput.tap();
      await expect(this.infoScreen.postalCodeInput).toBeFocused();
      await this.infoScreen.postalCodeInput.fill(customer.postalCode);
      // The keyboard can cover the Continue button; Return on the last field closes it (keyboard.hide() takes ~18 s on iOS).
      await this.screen.pressButton('ENTER');
      await this.infoScreen.continueButton.tap();
      await this.overviewScreen.waitUntilShown();
    });
  }

  /** On the overview, scrolls down to the Finish button; on Android, off-screen elements are not in the tree. */
  async scrollToFinish(): Promise<void> {
    await test.step('Scroll to the Finish button', async () => {
      await this.overviewScreen.finishButton.scrollIntoViewIfNeeded();
    });
  }

  /** Places the order from the overview, ending on the order confirmation. */
  async finish(): Promise<void> {
    await test.step('Finish the order', async () => {
      await this.overviewScreen.finishButton.scrollIntoViewIfNeeded();
      await this.overviewScreen.finishButton.tap();
      await this.completeScreen.waitUntilShown();
    });
  }
}
