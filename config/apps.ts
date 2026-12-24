// App under test: Sauce Labs sample app 2.7.1, qa build (SPEC §3).
// Files live in the git-ignored apps/ folder; SPEC §3 has the download command.
// Other APP_ENVs add their builds here once real builds exist.
import { resolve } from 'node:path';

const appsDir = resolve(import.meta.dirname, '..', 'apps');

export const appVersion = '2.7.1';

export const apps = {
  android: {
    bundleId: 'com.swaglabsmobileapp',
    file: resolve(appsDir, 'Android.SauceLabs.Mobile.Sample.app.2.7.1.apk'),
  },
  ios: {
    bundleId: 'com.saucelabs.SwagLabsMobileApp',
    file: resolve(appsDir, 'iOS.Simulator.SauceLabs.Mobile.Sample.app.2.7.1.zip'),
  },
} as const;
