import { test, expect } from '@playwright/test';

test.describe('Server health', () => {
  test('JF-00 server is up and setup is complete', async ({ request }) => {
    const response = await request.get('/System/Info/Public');
    expect(response.status()).toBe(200);

    const info = await response.json();
    expect(info.StartupWizardCompleted).toBe(true);
  });
});
