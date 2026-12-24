// test.step comes from @playwright/test: @mobilewright/test is imported only in src/fixtures (SPEC D21).
import { test } from '@playwright/test';
import type { User } from '../data/users';
import type { LoginScreen } from '../screens/login.screen';

export class LoginFlow {
  constructor(private readonly loginScreen: LoginScreen) {}

  /** Enters the user's credentials on the Login screen and taps Login. */
  async loginAs(user: User): Promise<void> {
    await test.step(`Log in as ${user.username}`, async () => {
      await this.loginScreen.waitUntilShown();
      await this.loginScreen.usernameInput.fill(user.username);
      await this.loginScreen.passwordInput.fill(user.password, { mask: true });
      await this.loginScreen.loginButton.tap();
    });
  }
}
