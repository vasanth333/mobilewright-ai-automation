// Two projects, one per platform (SPEC §6). Run one with --project android or --project ios (D7).
import { defineConfig, type MobilewrightUseOptions } from 'mobilewright';
import { apps } from './config/apps';
import { androidDevice } from './config/devices/android';
import { iosDevice } from './config/devices/ios';
import './config/env'; // stops the run if APP_ENV or EXECUTION is missing (D13)

// Mobilewright records video at runtime, but MobilewrightUseOptions has no `video` field (SPEC §6).
// Remove this cast when Mobilewright adds the field.
const localVideo = { video: 'retain-on-failure' } as MobilewrightUseOptions;

export default defineConfig({
  testDir: './tests',
  workers: 1, // one device per command (D7)
  retries: 1, // a pass on retry is reported as flaky (D11)
  timeout: 60_000, // D19
  expect: { timeout: 10_000 },
  autoAppLaunch: true, // relaunch the app before each test
  viewTree: 'on-failure',
  // Allure and JUnit are added in phase 1 step 4 (D14).
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    animations: 'off',
    screenshot: 'only-on-failure',
    actionTimeout: 10_000,
    appLaunchTimeout: 30_000,
    allocationTimeout: 60_000, // fail fast when the device is not running (D5)
    ...localVideo,
  },
  projects: [
    {
      name: 'android',
      use: { ...androidDevice, bundleId: apps.android.bundleId, installApps: apps.android.file },
    },
    {
      name: 'ios',
      use: { ...iosDevice, bundleId: apps.ios.bundleId, installApps: apps.ios.file },
    },
  ],
});
