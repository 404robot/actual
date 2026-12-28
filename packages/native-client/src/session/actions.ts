import { send, startEngine } from '@actual-app/core/native';

import { createDeviceHost } from '#engine/device-host';

import {
  followSync,
  getSession,
  refreshBudget,
  updateSession,
} from './session';

type Result = { error?: string };

let starting: Promise<void> | null = null;

/**
 * Starts the engine and opens the budget that was open last. Nothing here
 * waits for the network, so the app opens just as fast without one.
 */
export function start(): Promise<void> {
  starting ??= startOnce().catch(error => {
    console.error('Could not start', error);
    starting = null;
    updateSession({ status: 'failed' });
  });
  return starting;
}

async function startOnce() {
  updateSession({ status: 'starting' });
  await startEngine(createDeviceHost());
  followSync();

  const serverUrl = await send('get-server-url');
  updateSession({
    serverUrl: serverUrl || null,
    isSetUp: await send('get-did-bootstrap'),
  });

  const lastBudget = await send('get-last-opened-backup');
  if (lastBudget) {
    await openBudget(lastBudget);
  }
  updateSession({ status: 'ready' });
  void checkSignIn();
}

/** Finds out whether the saved sign-in still works, once online. */
export async function checkSignIn() {
  if (!getSession().serverUrl) {
    updateSession({ isSignedIn: false });
    return;
  }
  const user = await send('subscribe-get-user');
  if (user && 'offline' in user && user.offline) {
    // Not reachable is no reason to ask for the password again
    updateSession({ isSignedIn: true });
    return;
  }
  const isExpired = user && 'tokenExpired' in user && user.tokenExpired;
  updateSession({ isSignedIn: Boolean(user) && !isExpired });
}

export function normalizeServerUrl(input: string): string {
  const trimmed = input.trim().replace(/\/+$/, '');
  return /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
}

export type LoginMethod = { method: string; displayName: string };

export async function connectToServer(
  input: string,
): Promise<Result & { needsBootstrap?: boolean; methods?: LoginMethod[] }> {
  const url = normalizeServerUrl(input);
  const status = await send('subscribe-needs-bootstrap', { url });
  if ('error' in status) {
    return { error: status.error };
  }
  await closeBudget();
  // The other server must not get to see the token of this one
  await send('subscribe-sign-out');
  const result = await send('set-server-url', { url, validate: false });
  if (result && 'error' in result && result.error) {
    return { error: result.error };
  }
  updateSession({ serverUrl: url, isSignedIn: false });
  return {
    needsBootstrap: !status.bootstrapped,
    methods: (status.availableLoginMethods ?? []).filter(
      method => method.active,
    ),
  };
}

export async function getLoginMethods(): Promise<LoginMethod[]> {
  const status = await send('subscribe-needs-bootstrap');
  return 'error' in status
    ? []
    : (status.availableLoginMethods ?? []).filter(method => method.active);
}

export async function signInWithPassword(password: string): Promise<Result> {
  const result = await send('subscribe-sign-in', {
    password,
    loginMethod: 'password',
  });
  if (result.error) {
    return { error: result.error };
  }
  onSignedIn();
  return {};
}

export async function createServerPassword(password: string): Promise<Result> {
  const result = await send('subscribe-bootstrap', { password });
  return result.error ? result : signInWithPassword(password);
}

export async function signInWithToken(token: string) {
  await send('subscribe-set-token', { token });
  onSignedIn();
}

function onSignedIn() {
  updateSession({ isSignedIn: true, isSetUp: true });
  if (getSession().budget) {
    void sync();
  }
}

export async function continueWithoutServer() {
  await send('set-server-url', { url: null });
  updateSession({ serverUrl: null, isSignedIn: false, isSetUp: true });
}

export async function signOut() {
  await closeBudget();
  await send('subscribe-sign-out');
  await send('set-server-url', { url: null });
  updateSession({ serverUrl: null, isSignedIn: false, isSetUp: false });
}

export async function openBudget(id: string): Promise<Result> {
  const result = await send('load-budget', { id });
  if (result.error) {
    return { error: result.error };
  }
  await refreshBudget();
  void sync();
  return {};
}

export async function closeBudget() {
  if (getSession().budget) {
    await send('close-budget');
  }
  updateSession({ budget: null, sync: { type: 'local' } });
}

export async function downloadBudget(
  cloudFileId: string,
  localId?: string,
): Promise<Result> {
  const result = await send('download-budget', { cloudFileId, localId });
  if (result.error) {
    // The budget can be complete and open even though the sync after the
    // download failed
    await refreshBudget();
    return getSession().budget ? {} : { error: result.error.reason };
  }
  await refreshBudget();
  updateSession({ sync: { type: 'synced', at: new Date() } });
  return {};
}

export async function createBudget(name: string): Promise<Result> {
  const budgetName = await send('unique-budget-name', { name });
  const result = await send('create-budget', { budgetName });
  if (result && 'error' in result && result.error) {
    return { error: result.error };
  }
  await refreshBudget();
  // It was put on the server right away when signed in
  void sync();
  return {};
}

export async function createDemoBudget() {
  await send('create-demo-budget');
  await refreshBudget();
  // From the welcome screen: only now, or the list of budgets would flash up
  if (!getSession().isSetUp) {
    await continueWithoutServer();
  }
}

/** Puts a budget that only exists on this phone on the server. */
export async function uploadBudget(): Promise<Result> {
  const result = await send('upload-budget');
  await refreshBudget();
  if (result.error) {
    return { error: result.error.reason };
  }
  void sync();
  return {};
}

export async function sync() {
  const { budget, serverUrl } = getSession();
  if (!budget?.cloudFileId || !serverUrl) {
    updateSession({ sync: { type: 'local' } });
    return;
  }
  try {
    await send('sync');
  } catch (error) {
    console.error('Sync failed', error);
    updateSession({ sync: { type: 'error', reason: 'unknown' } });
  }
}

/** Checks the password of an encrypted budget and keeps its key. */
export async function unlockBudget(
  cloudFileId: string,
  password: string,
): Promise<Result> {
  const result = await send('key-test', { cloudFileId, password });
  if (result.error) {
    return { error: result.error.reason };
  }
  if (getSession().budget) {
    void sync();
  }
  return {};
}
