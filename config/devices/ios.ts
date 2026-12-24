// Local iOS Simulator (SPEC §4, D26). iOS is parked (SPEC status line).
// The iPhone 16 Pro (iOS 18.2) was dropped per D12: Mobilewright taps miss on it (SPEC §16).
// The iPhone 14 below is the D12 fallback and has not been run yet.
import type { MobilewrightUseOptions } from 'mobilewright';

export const iosDevice = {
  platform: 'ios',
  deviceType: 'simulator',
  deviceName: /iPhone 14$/,
  osVersion: '17.5',
} as const satisfies MobilewrightUseOptions;
