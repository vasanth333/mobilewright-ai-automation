import type { Locator } from 'mobilewright';
import type { ById } from '../platform/by-id';

/** Login screen: the first screen after launch. */
export class LoginScreen {
  readonly usernameInput: Locator;
  readonly passwordInput: Locator;
  readonly loginButton: Locator;

  constructor(byId: ById) {
    this.usernameInput = byId('test-Username');
    this.passwordInput = byId('test-Password');
    this.loginButton = byId('test-LOGIN');
  }

  /**
   * Waits until the Login screen is showing after the app launches.
   * Only valid right after launch: on Android the Login elements stay in the tree after login (SPEC §16),
   * so a "back on Login" check must also assert that the Products screen is hidden.
   */
  async waitUntilShown(): Promise<void> {
    await this.usernameInput.waitFor({ state: 'visible' });
  }
}
