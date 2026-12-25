import { test, expect, details } from '../../src/fixtures';

test.describe('Authentication', () => {
  test(
    'standard user logs in and sees the Products screen',
    details({
      id: 'AUTH-01',
      feature: 'Authentication',
      severity: 'critical',
      tags: ['@smoke'],
      description: 'A standard user logs in with valid credentials and lands on the Products screen.',
    }),
    async ({ loginFlow, productsScreen, users }) => {
      // When the standard user logs in
      await loginFlow.loginAs(users.standard);

      // Then the Products screen is shown
      await expect(productsScreen.title).toBeVisible();
    },
  );

  // Validation case: input users.lockedOut, expected message.
  const LOCKED_OUT_ERROR = 'Sorry, this user has been locked out.';

  test(
    'locked-out user sees an error and stays on the Login screen',
    details({
      id: 'AUTH-02',
      feature: 'Authentication',
      severity: 'critical',
      description:
        'A locked-out user enters valid credentials, taps Login, sees the locked-out error and stays on the Login screen.',
    }),
    async ({ loginFlow, loginScreen, productsScreen, users }) => {
      // When the locked-out user tries to log in
      await loginFlow.loginAs(users.lockedOut);

      // Then the locked-out error is shown
      await expect(loginScreen.errorText).toHaveText(LOCKED_OUT_ERROR);

      // Then the user is still on the Login screen
      await expect(loginScreen.loginButton).toBeVisible();
      await expect(productsScreen.title).toBeHidden();
    },
  );
});
