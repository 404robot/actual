const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// The engine asks for Node's crypto module (see vite.native.config.mts in
// loot-core); this native module has the same API
const NATIVE_MODULES = {
  crypto: 'react-native-quick-crypto',
  'node:crypto': 'react-native-quick-crypto',
};

config.resolver.resolveRequest = (context, moduleName, platform) =>
  context.resolveRequest(
    context,
    NATIVE_MODULES[moduleName] ?? moduleName,
    platform,
  );

module.exports = config;
