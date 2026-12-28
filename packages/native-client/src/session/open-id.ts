import { send } from '@actual-app/core/native';
import * as WebBrowser from 'expo-web-browser';

import { signInWithToken } from './actions';

// Servers only return to addresses on `localhost` or their own host
const RETURN_URL = 'actualbudget://localhost';

/** Signs in on the page of the OpenID provider, in a browser sheet. */
export async function signInWithOpenId(): Promise<{
  error?: string;
  isCancelled?: boolean;
}> {
  const result = await send('subscribe-sign-in', {
    returnUrl: RETURN_URL,
    loginMethod: 'openid',
  });
  if (result.error || !result.redirectUrl) {
    return { error: result.error ?? 'openid-setup-failed' };
  }

  const session = await WebBrowser.openAuthSessionAsync(
    result.redirectUrl,
    RETURN_URL,
  );
  if (session.type !== 'success') {
    return { isCancelled: true };
  }
  const token = /[?&]token=([^&#]+)/.exec(session.url)?.[1];
  if (!token) {
    return { error: 'openid-setup-failed' };
  }
  await signInWithToken(decodeURIComponent(token));
  return {};
}
