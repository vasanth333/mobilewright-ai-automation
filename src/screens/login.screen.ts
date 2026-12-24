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

  /** Waits until the Login screen is showing after the app launches. */
  async waitUntilShown(): Promise<void> {
    await this.usernameInput.waitFor({ state: 'visible' });
  }
}
