import { test, expect, details } from '../../src/fixtures';

// Each key locator must match exactly one element inside its screen (locator-strategy skill).
// Soft checks, so one run names every broken locator as "<Screen>.<locator>", not only the first.
test.describe('Locator health', () => {
  test(
    'key locators match exactly one element on every screen',
    details({
      id: 'HLT-01',
      feature: 'Locator health',
      severity: 'normal',
      tags: ['@health'],
      description:
        'Goes through login, products, cart and checkout once and checks that each screen’s key locators match exactly one element inside their container.',
    }),
    async ({
      loginScreen,
      loginFlow,
      productsScreen,
      header,
      shoppingFlow,
      cartScreen,
      checkoutFlow,
      checkoutInfoScreen,
      checkoutOverviewScreen,
      checkoutCompleteScreen,
      users,
      products,
      newCustomer,
    }) => {
      // Then the Login screen's locators are unique
      await expect.soft(loginScreen.content, 'LoginScreen.content').toHaveCount(1);
      await expect.soft(loginScreen.usernameInput, 'LoginScreen.usernameInput').toHaveCount(1);
      await expect.soft(loginScreen.passwordInput, 'LoginScreen.passwordInput').toHaveCount(1);
      await expect.soft(loginScreen.loginButton, 'LoginScreen.loginButton').toHaveCount(1);

      // When the standard user logs in
      await loginFlow.loginAs(users.standard);

      // Then the Products screen's locators are unique; the header is checked here, before screens stack (SPEC §16)
      await expect(productsScreen.title).toBeVisible();
      const backpack = productsScreen.productCard(products.backpack.name);
      await expect.soft(productsScreen.title, 'ProductsScreen.title').toHaveCount(1);
      await expect.soft(backpack.root, 'ProductCard(Backpack).root').toHaveCount(1);
      await expect.soft(backpack.addToCartButton, 'ProductCard(Backpack).addToCartButton').toHaveCount(1);
      await expect.soft(header.cartButton, 'Header.cartButton').toHaveCount(1);

      // When the Backpack is added and the cart opened
      await shoppingFlow.addToCart(products.backpack);
      await shoppingFlow.openCart();

      // Then the Cart screen's locators are unique
      await expect.soft(cartScreen.content, 'CartScreen.content').toHaveCount(1);
      await expect.soft(cartScreen.checkoutButton, 'CartScreen.checkoutButton').toHaveCount(1);

      // When checkout starts
      await checkoutFlow.startCheckout();

      // Then the information form's locators are unique
      await expect.soft(checkoutInfoScreen.content, 'CheckoutInfoScreen.content').toHaveCount(1);
      await expect.soft(checkoutInfoScreen.firstNameInput, 'CheckoutInfoScreen.firstNameInput').toHaveCount(1);
      await expect.soft(checkoutInfoScreen.lastNameInput, 'CheckoutInfoScreen.lastNameInput').toHaveCount(1);
      await expect.soft(checkoutInfoScreen.postalCodeInput, 'CheckoutInfoScreen.postalCodeInput').toHaveCount(1);
      await expect.soft(checkoutInfoScreen.continueButton, 'CheckoutInfoScreen.continueButton').toHaveCount(1);

      // When the customer's details are entered
      await checkoutFlow.enterCustomerDetails(newCustomer);

      // When the overview is scrolled to the Finish button
      await checkoutFlow.scrollToFinish();

      // Then the overview's locators are unique
      await expect.soft(checkoutOverviewScreen.content, 'CheckoutOverviewScreen.content').toHaveCount(1);
      await expect.soft(checkoutOverviewScreen.itemTotal, 'CheckoutOverviewScreen.itemTotal').toHaveCount(1);
      await expect.soft(checkoutOverviewScreen.finishButton, 'CheckoutOverviewScreen.finishButton').toHaveCount(1);

      // When the order is finished
      await checkoutFlow.finish();

      // Then the confirmation's locators are unique
      await expect.soft(checkoutCompleteScreen.content, 'CheckoutCompleteScreen.content').toHaveCount(1);
      await expect
        .soft(checkoutCompleteScreen.thankYouMessage, 'CheckoutCompleteScreen.thankYouMessage')
        .toHaveCount(1);
    },
  );
});
