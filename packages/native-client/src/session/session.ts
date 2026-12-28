import { useSyncExternalStore } from 'react';

import { on, send } from '@actual-app/core/native';

export type SyncState =
  // Nothing to sync with: no server, or the budget was never uploaded
  | { type: 'local' }
  | { type: 'syncing' }
  | { type: 'synced'; at: Date }
  | { type: 'offline' }
  | { type: 'signed-out' }
  | { type: 'error'; reason: string };

export type OpenBudget = {
  id: string;
  name: string;
  cloudFileId: string | null;
};

export type Session = {
  status: 'starting' | 'failed' | 'ready';
  serverUrl: string | null;
  isSignedIn: boolean;
  // False until the person either connected or chose to go without a server
  isSetUp: boolean;
  budget: OpenBudget | null;
  sync: SyncState;
};

let session: Session = {
  status: 'starting',
  serverUrl: null,
  isSignedIn: false,
  isSetUp: false,
  budget: null,
  sync: { type: 'local' },
};
const listeners = new Set<() => void>();

export function getSession(): Session {
  return session;
}

export function updateSession(changes: Partial<Session>) {
  session = { ...session, ...changes };
  listeners.forEach(listener => listener());
}

export function useSession(): Session {
  return useSyncExternalStore(listener => {
    listeners.add(listener);
    return () => listeners.delete(listener);
  }, getSession);
}

/** Follows the engine's sync events; call once, after the engine started. */
export function followSync() {
  on('sync-event', event => {
    switch (event.type) {
      case 'start':
        updateSession({ sync: { type: 'syncing' } });
        break;
      case 'success':
        updateSession({
          sync: event.syncDisabled
            ? { type: 'local' }
            : { type: 'synced', at: new Date() },
        });
        break;
      case 'unauthorized':
        updateSession({ isSignedIn: false, sync: { type: 'signed-out' } });
        break;
      case 'error':
        if (event.subtype === 'network') {
          updateSession({ sync: { type: 'offline' } });
        } else if (event.subtype === 'token-expired') {
          updateSession({ isSignedIn: false, sync: { type: 'signed-out' } });
        } else {
          updateSession({
            sync: { type: 'error', reason: event.subtype ?? 'unknown' },
          });
        }
        break;
      default:
        break;
    }
  });
  on('prefs-updated', () => void refreshBudget());
}

/** Reads which budget is open and where it syncs to. */
export async function refreshBudget() {
  const prefs = await send('load-prefs');
  updateSession({
    budget: prefs?.id
      ? {
          id: prefs.id,
          name: prefs.budgetName ?? '',
          cloudFileId: prefs.cloudFileId ?? null,
        }
      : null,
  });
}
