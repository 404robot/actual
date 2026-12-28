import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AccessibilityInfo } from 'react-native';

import { send } from '@actual-app/core/native';

import type { AccountSummary } from '#data/queries';

import { getSession } from './session';

export type BankSync = {
  isRunning: boolean;
  error: string | null;
  start: (accounts: AccountSummary[]) => void;
};

/** Has the server get new transactions for linked accounts. */
export function useBankSync(): BankSync {
  const { t } = useTranslation();
  const [isRunning, setIsRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function start(accounts: AccountSummary[]) {
    if (isRunning) {
      return;
    }
    if (!getSession().isSignedIn) {
      setError(t('Sign in to your server first. It talks to the bank.'));
      return;
    }
    setIsRunning(true);
    setError(null);
    try {
      const { errors, newTransactions } = await send('accounts-bank-sync', {
        ids: accounts.map(({ id }) => id),
      });
      const failed = accounts.filter(({ id }) =>
        errors.some(({ accountId }) => accountId === id),
      );
      if (failed.length > 0) {
        setError(
          t(
            'Did not work for {{names}}. If it keeps happening, link the account again in the web app.',
            { names: failed.map(({ name }) => name).join(', ') },
          ),
        );
      } else {
        AccessibilityInfo.announceForAccessibility(
          newTransactions.length > 0
            ? t('New transactions arrived')
            : t('No new transactions'),
        );
      }
    } catch (thrown) {
      console.error('Could not sync with the bank', thrown);
      setError(t('The bank could not be reached. Try again later.'));
    }
    setIsRunning(false);
  }

  return { isRunning, error, start: accounts => void start(accounts) };
}
