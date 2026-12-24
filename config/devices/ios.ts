// Local iOS Simulator (SPEC §4, D12, D26). Start it with: xcrun simctl boot "iPhone 14"
// iPhone 14 is 390x844 pt, the size the app lays itself out for. On the iPhone 16 Pro (402x874)
// the screen tree reports every element offset from where it is drawn, so taps miss (SPEC §16).
import type { MobilewrightUseOptions } from 'mobilewright';

const name = 'iPhone 14';
const osVersion = '18.2';

export const iosDevice = {
  platform: 'ios',
  deviceType: 'simulator',
  deviceName: new RegExp(`^${name}$`),
  osVersion,
} as const satisfies MobilewrightUseOptions;

/** Shown in the Allure environment section. */
export const iosDeviceSummary = `${name} simulator, iOS ${osVersion}`;
