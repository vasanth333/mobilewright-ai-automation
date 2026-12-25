import type { Locator } from 'mobilewright';
import type { ById } from '../platform/by-id';

/** Login screen: the first screen after launch. */
export class LoginScreen {
  readonly content: Locator;
  readonly usernameInput: Locator;
  readonly passwordInput: Locator;
  readonly loginButton: Locator;

  constructor(byId: ById) {
    this.content = byId('test-Login');
    this.usernameInput = byId('test-Username', this.content);
    this.passwordInput = byId('test-Password', this.content);
    this.loginButton = byId('test-LOGIN', this.content);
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
