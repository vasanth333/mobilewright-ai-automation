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
});
