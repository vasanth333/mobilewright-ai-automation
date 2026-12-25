// Tests import `test` and `expect` from here, never from @mobilewright/test (SPEC §9).
import { test as base, expect } from '@mobilewright/test';
import { Header } from '../components/header';
import { randomCustomer, type Customer } from '../data/customers';
import { products } from '../data/products';
import { users } from '../data/users';
import { CheckoutFlow } from '../flows/checkout.flow';
import { LoginFlow } from '../flows/login.flow';
import { ShoppingFlow } from '../flows/shopping.flow';
import { byIdFor, type ById } from '../platform/by-id';
import { CartScreen } from '../screens/cart.screen';
import { CheckoutCompleteScreen } from '../screens/checkout-complete.screen';
import { CheckoutInfoScreen } from '../screens/checkout-info.screen';
import { CheckoutOverviewScreen } from '../screens/checkout-overview.screen';
import { LoginScreen } from '../screens/login.screen';
import { ProductsScreen } from '../screens/products.screen';

type Fixtures = {
  ids: ById;
  users: typeof users;
  products: typeof products;
  /** A new customer for each test, attached to the report. */
  newCustomer: Customer;
  header: Header;
  loginScreen: LoginScreen;
  productsScreen: ProductsScreen;
  cartScreen: CartScreen;
  checkoutInfoScreen: CheckoutInfoScreen;
  checkoutOverviewScreen: CheckoutOverviewScreen;
  checkoutCompleteScreen: CheckoutCompleteScreen;
  loginFlow: LoginFlow;
  shoppingFlow: ShoppingFlow;
  checkoutFlow: CheckoutFlow;
  /** App on the Products screen as the standard user. Login tests do not use it. */
  loggedIn: void;
};

export const test = base.extend<Fixtures>({
  // The only fixture that reads `platform` until the device-log fixture arrives (SPEC §9, D29).
  ids: async ({ screen, platform }, use) => {
    if (!platform) {
      throw new Error('This project has no use.platform. Set it in mobilewright.config.ts.');
    }
    await use(byIdFor(screen, platform));
  },
  // eslint-disable-next-line no-empty-pattern -- Playwright fixtures need an object pattern
  users: async ({}, use) => {
    await use(users);
  },
  // eslint-disable-next-line no-empty-pattern -- Playwright fixtures need an object pattern
  products: async ({}, use) => {
    await use(products);
  },
  // eslint-disable-next-line no-empty-pattern -- Playwright fixtures need an object pattern
  newCustomer: async ({}, use, testInfo) => {
    const buyer = randomCustomer();
    await testInfo.attach('customer', { body: JSON.stringify(buyer, null, 2), contentType: 'application/json' });
    await use(buyer);
  },
  header: async ({ ids }, use) => {
    await use(new Header(ids));
  },
  // The app was just relaunched (SPEC §9), so wait for Login before anyone uses it.
  loginScreen: async ({ ids }, use) => {
    const loginScreen = new LoginScreen(ids);
    await loginScreen.waitUntilShown();
    await use(loginScreen);
  },
  productsScreen: async ({ ids }, use) => {
    await use(new ProductsScreen(ids));
  },
  cartScreen: async ({ ids }, use) => {
    await use(new CartScreen(ids));
  },
  checkoutInfoScreen: async ({ ids }, use) => {
    await use(new CheckoutInfoScreen(ids));
  },
  checkoutOverviewScreen: async ({ ids }, use) => {
    await use(new CheckoutOverviewScreen(ids));
  },
  checkoutCompleteScreen: async ({ ids }, use) => {
    await use(new CheckoutCompleteScreen(ids));
  },
  loginFlow: async ({ loginScreen }, use) => {
    await use(new LoginFlow(loginScreen));
  },
  shoppingFlow: async ({ productsScreen, header, cartScreen }, use) => {
    await use(new ShoppingFlow(productsScreen, header, cartScreen));
  },
  checkoutFlow: async (
    { cartScreen, checkoutInfoScreen, checkoutOverviewScreen, checkoutCompleteScreen, screen },
    use,
  ) => {
    await use(new CheckoutFlow(cartScreen, checkoutInfoScreen, checkoutOverviewScreen, checkoutCompleteScreen, screen));
  },
  // Logs in through the screens: the app has no backend to shortcut (SPEC §9).
  loggedIn: async ({ loginFlow, productsScreen, users }, use) => {
    await loginFlow.loginAs(users.standard);
    await productsScreen.waitUntilShown();
    await use();
  },
});

export { expect };
export { details } from './details';
export { customer } from '../data/customers';
