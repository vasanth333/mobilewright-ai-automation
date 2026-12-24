import { test, expect } from '../../src/fixtures';

test.describe('Authentication', () => {
  test(
    'standard user logs in and sees the Products screen',
    {
      tag: ['@smoke', '@regression'],
      annotation: [
        { type: 'requirement', description: 'AUTH-01' },
        {
          type: 'description',
          description: 'A standard user logs in with valid credentials and lands on the Products screen.',
        },
        { type: 'feature', description: 'Authentication' },
        { type: 'severity', description: 'critical' },
      ],
    },
    async ({ loginFlow, productsScreen, users }) => {
      await loginFlow.loginAs(users.standard);

      await expect(productsScreen.title).toBeVisible();
    },
  );
});
