/**
 * Decides where links to the app lead. A server returns to
 * `actualbudget://localhost/openid-cb?token=…` after an OpenID sign-in, which
 * the sign-in screen is waiting for; it is not a screen.
 */
export function redirectSystemPath({ path }: { path: string }) {
  return path.includes('openid-cb') ? null : path;
}
