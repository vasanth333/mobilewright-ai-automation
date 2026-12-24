import { defineConfig } from 'mobilewright';

export default defineConfig({
  testDir: "./tests",
  platform: "ios",
  bundleId: "com.saucelabs.SwagLabsMobileApp",
  reporter: [['html', { open: 'never' }]],
});
