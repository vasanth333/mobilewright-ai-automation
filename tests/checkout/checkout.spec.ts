import { test, expect, details } from '../../src/fixtures';

test.describe('Checkout', () => {
  test(
    'standard user places an order for one product',
    details({
      id: 'CHK-01',
      feature: 'Checkout',
      severity: 'critical',
      tags: ['@smoke'],
      description:
        'A logged-in standard user adds the Backpack to the cart, checks out as a new customer, sees the item total and gets the order confirmation.',
    }),
    async ({
      loggedIn,
      shoppingFlow,
      checkoutFlow,
      checkoutOverviewScreen,
      checkoutCompleteScreen,
      products,
      newCustomer,
    }) => {
      void loggedIn;

      // Given the Backpack is in the cart
      await shoppingFlow.addToCart(products.backpack);
      await shoppingFlow.openCart();

      // When a new customer checks out with valid details
      await checkoutFlow.startCheckout();
      await checkoutFlow.enterCustomerDetails(newCustomer);

      // Then the overview shows the Backpack's price as the item total
      await expect(checkoutOverviewScreen.itemTotal).toHaveText(`Item total: ${products.backpack.price}`);

      // When the order is finished
      await checkoutFlow.finish();

      // Then the order confirmation is shown
      await expect(checkoutCompleteScreen.thankYouMessage).toBeVisible();
    },
  );
});
