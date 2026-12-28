import { createRequire } from 'node:module';

import type * as Engine from '@actual-app/core/native';

import { createNodeHost } from './node-host';

/**
 * One phone: its own copy of the engine, with its own files. The engine keeps
 * its state in module variables, so every device needs a fresh module.
 */
export async function createDevice(root: string) {
  const require = createRequire(import.meta.url);
  const path = require.resolve('@actual-app/core/native');
  delete require.cache[path];
  const engine = require(path) as typeof Engine;

  const { host, network, secrets } = createNodeHost(root);
  const syncErrors: Array<string | undefined> = [];
  engine.on('sync-event', event => {
    if (event.type === 'error') {
      syncErrors.push(event.subtype);
    }
  });
  await engine.startEngine(host);
  return { ...engine, host, network, secrets, syncErrors };
}

export type Device = Awaited<ReturnType<typeof createDevice>>;
