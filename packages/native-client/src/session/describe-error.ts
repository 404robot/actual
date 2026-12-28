import type { TFunction } from 'i18next';

/** Says what went wrong for the reasons the engine and the server give. */
export function describeError(t: TFunction, reason: string): string {
  switch (reason) {
    case 'invalid-password':
      return t('That password is not right. Try again.');
    case 'network':
    case 'network-failure':
    case 'get-server-failure':
    case 'download-failure':
      return t(
        "The server can't be reached. Check the address and your connection.",
      );
    case 'parse-failure':
      return t('There is no Actual server at this address.');
    case 'decrypt-failure':
      return t('This password does not unlock the budget. Try again.');
    case 'old-key-style':
    case 'unsupported-key':
      return t(
        'This budget is encrypted in a way this app does not support. Create a new encryption key in the web app.',
      );
    case 'out-of-sync-migrations':
    case 'out-of-sync-data':
    case 'invalid-schema':
      return t(
        'This budget was changed by a newer version of Actual. Update this app to open it.',
      );
    case 'clock-drift':
      return t(
        "The time on this phone differs too much from the server. Check the date and time in the phone's settings.",
      );
    case 'unauthorized':
    case 'token-expired':
    case 'not-logged-in':
      return t('You have been signed out. Sign in again.');
    case 'openid-setup-failed':
    case 'openid-not-configured':
      return t('OpenID is not set up correctly on the server.');
    default:
      return t('Something went wrong ({{reason}}).', { reason });
  }
}
