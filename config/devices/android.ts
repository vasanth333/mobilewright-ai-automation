// Local Android emulator (SPEC §4, D9, D26). Start it with: emulator -avd Pixel_9_Pro
import type { MobilewrightUseOptions } from 'mobilewright';

// The device name, not the AVD id Pixel_9_Pro.
const name = 'Pixel 9 Pro';
const osVersion = '16';

export const androidDevice = {
  platform: 'android',
  deviceType: 'emulator',
  deviceName: new RegExp(`^${name}$`),
  osVersion,
} as const satisfies MobilewrightUseOptions;

/** Shown in the Allure environment section. */
export const androidDeviceSummary = `${name} emulator, Android ${osVersion}`;
