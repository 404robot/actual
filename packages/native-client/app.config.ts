import type { ExpoConfig } from 'expo/config';

import { version } from './package.json';

// The icons are the ones of the existing (Capacitor) app
const IOS_ICONS =
  '../mobile-client/ios/App/App/Assets.xcassets/AppIcon.appiconset';
const ANDROID_ICON =
  '../mobile-client/android/app/src/main/res/mipmap-xxxhdpi/ic_launcher_foreground.png';
const ICON_BACKGROUND = '#5c3dbb';

const config: ExpoConfig = {
  name: 'Actual Budget',
  slug: 'actual-native',
  version,
  // Also the scheme sync servers return to after an OpenID sign-in
  scheme: 'actualbudget',
  orientation: 'default',
  userInterfaceStyle: 'automatic',
  icon: `${IOS_ICONS}/AppIcon-512@2x.png`,
  ios: {
    // Not the id of the existing app: both can be installed side by side
    bundleIdentifier: 'org.actualbudget.native',
    supportsTablet: true,
    icon: {
      light: `${IOS_ICONS}/AppIcon-512@2x.png`,
      dark: `${IOS_ICONS}/AppIcon-Dark.png`,
      tinted: `${IOS_ICONS}/AppIcon-Tinted.png`,
    },
    infoPlist: {
      ITSAppUsesNonExemptEncryption: false,
      // Many people run their server at home without https. Plain http stays
      // blocked for everything outside the local network.
      NSAppTransportSecurity: { NSAllowsLocalNetworking: true },
      NSLocalNetworkUsageDescription:
        'Used to reach your Actual server when it runs on your home network.',
    },
  },
  android: {
    package: 'org.actualbudget.nativeapp',
    adaptiveIcon: {
      foregroundImage: ANDROID_ICON,
      backgroundColor: ICON_BACKGROUND,
    },
  },
  plugins: [
    'expo-router',
    // The keychain is used without asking for Face ID
    ['expo-secure-store', { faceIDPermission: false }],
    'expo-web-browser',
    '@react-native-community/datetimepicker',
    [
      'expo-splash-screen',
      {
        image: ANDROID_ICON,
        imageWidth: 200,
        backgroundColor: ICON_BACKGROUND,
      },
    ],
    './plugins/with-user-certificates.js',
  ],
  experiments: {
    reactCompiler: true,
    typedRoutes: false,
  },
};

// oxlint-disable-next-line import/no-default-export -- read by Expo
export default config;
