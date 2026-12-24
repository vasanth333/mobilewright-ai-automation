// Two projects, one per platform (SPEC §6). Run one with --project android or --project ios (D7).
import { MobilecliDriver } from '@mobilewright/driver-mobilecli';
import { defineConfig, type MobilewrightUseOptions } from 'mobilewright';
import { apps, appVersion } from './config/apps';
import { androidDevice, androidDeviceSummary } from './config/devices/android';
import { iosDevice, iosDeviceSummary } from './config/devices/ios';
import { appEnv, execution } from './config/env'; // stops the run if APP_ENV or EXECUTION is missing (D13)

// Each platform's npm script sets RESULTS_NAME (android / ios), so the two runs never overwrite each other's results.
// Running both projects in one command without a script writes to "all-projects".
const resultsName = process.env.RESULTS_NAME ?? 'all-projects';

// One mobilecli server per platform run. A run that starts the server also stops it when it ends,
// so two runs sharing the default port would cut each other off when run at the same time.
const mobilecliPorts: Record<string, number> = { android: 12001, ios: 12002 };
const mobilecliPort = mobilecliPorts[resultsName] ?? 12000;

// Mobilewright records video at runtime, but MobilewrightUseOptions has no `video` field (SPEC §6).
// Remove this cast when Mobilewright adds the field. RECORD_VIDEO=1 keeps videos of passing tests too.
const localVideo = {
  video: process.env.RECORD_VIDEO === '1' ? 'on' : 'retain-on-failure',
} as MobilewrightUseOptions;

export default defineConfig({
  testDir: './tests',
  // Per platform, because each run empties its output folder when it starts.
  outputDir: `test-results/${resultsName}`,
  driver: new MobilecliDriver({ url: `ws://localhost:${mobilecliPort}/ws` }),
  workers: 1, // one device per command (D7)
  retries: 1, // a pass on retry is reported as flaky (D11)
  timeout: 60_000, // D19
  expect: { timeout: 10_000 },
  autoAppLaunch: true, // relaunch the app before each test
  viewTree: 'on-failure',
  // Allure is the main report, HTML is for quick local debugging, JUnit is for other tools (SPEC §12).
  reporter: [
    ['list'],
    ['html', { open: 'never' }],
    ['junit', { outputFile: `results/${resultsName}/junit.xml` }],
    [
      'allure-playwright',
      {
        resultsDir: `allure-results/${resultsName}`,
        // Hide annotations that are not Allure metadata (e.g. Mobilewright's device.*) instead of showing them as steps.
        reportAnnotations: false,
        environmentInfo: {
          APP_ENV: appEnv,
          EXECUTION: execution,
          'App version': appVersion,
          'Android device': androidDeviceSummary,
          'iOS device': iosDeviceSummary,
        },
      },
    ],
  ],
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
