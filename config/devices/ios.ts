// Local iOS Simulator (SPEC §4, D26). iOS is parked (SPEC status line).
// The iPhone 16 Pro (iOS 18.2) was dropped per D12: Mobilewright taps miss on it (SPEC §16).
// The iPhone 14 below is the D12 fallback and has not been run yet.
import type { MobilewrightUseOptions } from 'mobilewright';

const name = 'iPhone 14';
const osVersion = '17.5';

export const iosDevice = {
  platform: 'ios',
  deviceType: 'simulator',
  deviceName: new RegExp(`^${name}$`),
  osVersion,
} as const satisfies MobilewrightUseOptions;

/** Shown in the Allure environment section. */
export const iosDeviceSummary = `${name} simulator, iOS ${osVersion}`;
