const fs = require('node:fs');
const path = require('node:path');

const {
  AndroidConfig,
  withAndroidManifest,
  withDangerousMod,
} = require('expo/config-plugins');

// Self-hosted servers often use a certificate from the owner's own authority,
// or none at all on a home network. Android refuses both unless the app says
// otherwise, and has no way to allow http for local addresses only.
const NETWORK_SECURITY_CONFIG = `<?xml version="1.0" encoding="utf-8"?>
<network-security-config>
    <base-config cleartextTrafficPermitted="true">
        <trust-anchors>
            <certificates src="system" />
            <certificates src="user" />
        </trust-anchors>
    </base-config>
</network-security-config>
`;

function withNetworkSecurityFile(config) {
  return withDangerousMod(config, [
    'android',
    async mod => {
      const directory = path.join(
        mod.modRequest.platformProjectRoot,
        'app/src/main/res/xml',
      );
      await fs.promises.mkdir(directory, { recursive: true });
      await fs.promises.writeFile(
        path.join(directory, 'network_security_config.xml'),
        NETWORK_SECURITY_CONFIG,
      );
      return mod;
    },
  ]);
}

function withNetworkSecurityAttribute(config) {
  return withAndroidManifest(config, mod => {
    const application = AndroidConfig.Manifest.getMainApplicationOrThrow(
      mod.modResults,
    );
    application.$['android:networkSecurityConfig'] =
      '@xml/network_security_config';
    return mod;
  });
}

module.exports = config =>
  withNetworkSecurityAttribute(withNetworkSecurityFile(config));
