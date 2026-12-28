import { useTranslation } from 'react-i18next';

import type { AccountSummary } from '#data/queries';
import { Row } from '#ui/Row';
import { Spinner } from '#ui/Spinner';

import type { BankSync } from './useBankSync';

type BankSyncRowProps = {
  title: string;
  bankSync: BankSync;
  accounts: AccountSummary[];
};

export function BankSyncRow({ title, bankSync, accounts }: BankSyncRowProps) {
  const { t } = useTranslation();
  const needsAttention = accounts.some(
    ({ bankLink }) => bankLink?.needsAttention,
  );
  return (
    <Row
      symbol="bank"
      title={title}
      subtitle={
        needsAttention
          ? t('The bank wants you to sign in again, in the web app.')
          : undefined
      }
      isAction
      value={bankSync.isRunning ? <Spinner /> : undefined}
      onPress={() => bankSync.start(accounts)}
    />
  );
}
