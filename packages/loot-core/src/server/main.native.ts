import { listen } from '#platform/server/connection/index.native';
import { setNativeHost } from '#platform/server/native-host';
import type { NativeHost } from '#platform/server/native-host';
import * as monthUtils from '#shared/months';
import { q } from '#shared/query';
import * as util from '#shared/util';
import type { Handlers } from '#types/handlers';
import type { ServerEvents } from '#types/server-events';

import { initApp, lib } from './main';

export type { NativeHost } from '#platform/server/native-host';
export { monthUtils, q, util };

/**
 * Starts the engine for the iOS and Android app. Budgets live in
 * `<dataDir>/Actual`, in the same layout the desktop app uses.
 */
export async function startEngine(host: NativeHost): Promise<void> {
  setNativeHost(host);
  process.env.ACTUAL_DOCUMENT_DIR = host.dataDir;
  // Only the storage of the web app needs shared memory, which Hermes lacks
  await initApp(false, '', { isSharedArrayBufferOverrideEnabled: true });
}

export function send<K extends keyof Handlers>(
  name: K,
  args?: Parameters<Handlers[K]>[0],
): Promise<Awaited<ReturnType<Handlers[K]>>> {
  return lib.send(name, args);
}

export function on<K extends keyof ServerEvents>(
  name: K,
  listener: (args: ServerEvents[K]) => void,
): () => void {
  return listen(name, listener);
}
