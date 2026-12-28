import type * as T from './platform';

export const isPlaywright = false;
export const isElectron: typeof T.isElectron = false;

export const OS: typeof T.OS = 'unknown';
export const env: typeof T.env = 'mobile';
// Decides how the engine stores data and sends requests, and the native app
// does both the way desktop does
export const isBrowser: typeof T.isBrowser = false;
// Only means the Capacitor apps
export const isNativeMobileApp: typeof T.isNativeMobileApp = false;

export const isIOSAgent: typeof T.isIOSAgent = false;
export const isIOS: typeof T.isIOS = false;
export const isAndroid: typeof T.isAndroid = false;
