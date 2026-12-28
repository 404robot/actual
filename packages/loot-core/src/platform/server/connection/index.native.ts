import type { Handlers } from '#types/handlers';
import type { ServerEvents } from '#types/server-events';

import type * as T from './index-types';

// The engine and the screens share one JavaScript runtime, so there is no
// channel to cross: events are handed straight to whoever listens.

type Listener<K extends keyof ServerEvents> = (args: ServerEvents[K]) => void;

const listeners = new Map<
  keyof ServerEvents,
  Set<Listener<keyof ServerEvents>>
>();

export const init: T.Init = function (
  _channel: Window | number,
  _handlers: Handlers,
) {
  // Nothing to connect
};

export const send: T.Send = function (type, args) {
  for (const listener of listeners.get(type) ?? []) {
    listener(args as ServerEvents[keyof ServerEvents]);
  }
};

export const getNumClients: T.GetNumClients = function () {
  return 1;
};

export const resetEvents: T.ResetEvents = function () {
  listeners.clear();
};

export function listen<K extends keyof ServerEvents>(
  type: K,
  listener: Listener<K>,
): () => void {
  const typed = listener as Listener<keyof ServerEvents>;
  const existing = listeners.get(type) ?? new Set();
  existing.add(typed);
  listeners.set(type, existing);
  return () => {
    existing.delete(typed);
  };
}
