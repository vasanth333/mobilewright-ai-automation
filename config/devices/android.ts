// Local Android emulator (SPEC §4, D9, D26). Start it with: emulator -avd Pixel_9_Pro
import type { MobilewrightUseOptions } from 'mobilewright';

export const androidDevice = {
  platform: 'android',
  deviceType: 'emulator',
  // Matches the device name "Pixel 9 Pro", not the AVD id Pixel_9_Pro.
  deviceName: /^Pixel 9 Pro$/,
  osVersion: '16',
} as const satisfies MobilewrightUseOptions;
