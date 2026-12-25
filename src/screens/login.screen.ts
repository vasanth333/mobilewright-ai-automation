import type { Locator } from 'mobilewright';
import type { ById } from '../platform/by-id';

/** Login screen: the first screen after launch. */
export class LoginScreen {
  readonly content: Locator;
  readonly usernameInput: Locator;
  readonly passwordInput: Locator;
  readonly loginButton: Locator;
  readonly errorText: Locator;
  private readonly errorMessage: Locator;

  constructor(byId: ById) {
    this.content = byId('test-Login');
    this.usernameInput = byId('test-Username', this.content);
    this.passwordInput = byId('test-Password', this.content);
    this.loginButton = byId('test-LOGIN', this.content);
    this.errorMessage = byId('test-Error message', this.content);
    // toHaveText reads only the matched element; on Android the container's own text is its ID label,
    // and the message sits on an unlabelled child. Chained locators search children only.
    this.errorText = this.errorMessage.getByText(/\S/);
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
