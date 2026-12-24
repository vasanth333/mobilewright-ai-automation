// test.step comes from @playwright/test: @mobilewright/test is imported only in src/fixtures (SPEC D21).
import { test } from '@playwright/test';
import { expect } from 'mobilewright';
import type { User } from '../data/users';
import type { LoginScreen } from '../screens/login.screen';

export class LoginFlow {
  constructor(private readonly loginScreen: LoginScreen) {}

  /** Enters the user's credentials on the Login screen and taps Login. */
  async loginAs(user: User): Promise<void> {
    await test.step(`Log in as ${user.username}`, async () => {
      // fill() types right after its tap; on a busy machine focus moves later and the text lands in the
      // previous field (SPEC §16). Tap, wait for focus, then fill. toBeFocused is used as a wait here.
      await this.loginScreen.usernameInput.tap();
      await expect(this.loginScreen.usernameInput).toBeFocused();
      await this.loginScreen.usernameInput.fill(user.username);
      await this.loginScreen.passwordInput.tap();
      await expect(this.loginScreen.passwordInput).toBeFocused();
      await this.loginScreen.passwordInput.fill(user.password, { mask: true });
      await this.loginScreen.loginButton.tap();
    });
  }
}
