import type { TFunction } from 'i18next';

import type { SymbolName } from '#ui/Symbol';

import type { SyncState } from './session';

type SyncStatus = {
  symbol: SymbolName;
  title: string;
  message?: string;
  /** What helps, if there is anything to do. */
  solution?: 'sign-in' | 'unlock' | 'download-again' | 'upload';
};

export function describeSync(t: TFunction, sync: SyncState): SyncStatus {
  switch (sync.type) {
    case 'local':
      return { symbol: 'phone', title: t('Only on this phone') };
    case 'syncing':
      return { symbol: 'syncing', title: t('Syncing…') };
    case 'synced':
      return { symbol: 'synced', title: t('Synced') };
    case 'offline':
      return {
        symbol: 'offline',
        title: t('Offline'),
        message: t("Changes stay on this phone and sync once you're back."),
      };
    case 'signed-out':
      return {
        symbol: 'problem',
        title: t('Signed out'),
        message: t('Sign in again to sync.'),
        solution: 'sign-in',
      };
    default:
      return { symbol: 'problem', ...describeProblem(t, sync.reason) };
  }
}

function describeProblem(
  t: TFunction,
  reason: string,
): Omit<SyncStatus, 'symbol'> {
  switch (reason) {
    case 'file-has-reset':
      return {
        title: t('Sync was reset'),
        message: t(
          'Another device reset this budget. Download it again to go on syncing.',
        ),
        solution: 'download-again',
      };
    case 'file-has-new-key':
    case 'decrypt-failure':
    case 'encrypt-failure':
      return {
        title: t('Encryption password needed'),
        message: t('The encryption of this budget was changed.'),
        solution: 'unlock',
      };
    case 'file-not-found':
      return {
        title: t('Not on the server any more'),
        message: t('Upload this budget to sync it again.'),
        solution: 'upload',
      };
    case 'invalid-schema':
    case 'out-of-sync-migrations':
      return {
        title: t('App update needed'),
        message: t('This budget was changed by a newer version of Actual.'),
      };
    default:
      return {
        title: t('Sync failed'),
        message: t(
          'Your changes are safe on this phone. If this keeps happening, reset sync in the web app ({{reason}}).',
          { reason },
        ),
      };
  }
}
