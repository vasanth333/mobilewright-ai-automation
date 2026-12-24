// Tests import `test` and `expect` from here, never from @mobilewright/test (SPEC §9).
import { test as base, expect } from '@mobilewright/test';
import { users } from '../data/users';
import { LoginFlow } from '../flows/login.flow';
import { byIdFor, type ById } from '../platform/by-id';
import { LoginScreen } from '../screens/login.screen';
import { ProductsScreen } from '../screens/products.screen';

type Fixtures = {
  ids: ById;
  users: typeof users;
  loginScreen: LoginScreen;
  productsScreen: ProductsScreen;
  loginFlow: LoginFlow;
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
  // The app was just relaunched (SPEC §9), so wait for Login before anyone uses it.
  loginScreen: async ({ ids }, use) => {
    const loginScreen = new LoginScreen(ids);
    await loginScreen.waitUntilShown();
    await use(loginScreen);
  },
  productsScreen: async ({ ids }, use) => {
    await use(new ProductsScreen(ids));
  },
  loginFlow: async ({ loginScreen }, use) => {
    await use(new LoginFlow(loginScreen));
  },
});

export { expect };
export { details } from './details';
