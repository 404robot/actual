import { useState } from 'react';
import { Trans, useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { Stack, useRouter } from 'expo-router';

import { loadAccounts } from '#data/queries';
import type { AccountSummary } from '#data/queries';
import { TRANSACTION_TABLES } from '#data/tables';
import { useEngineData } from '#data/useEngineData';
import { headerItems } from '#navigation/header-items';
import { ScreenScrollView } from '#navigation/ScreenScrollView';
import { useNewTransaction } from '#navigation/useNewTransaction';
import { BankSyncRow } from '#session/BankSyncRow';
import { useBankSync } from '#session/useBankSync';
import { usePullToSync } from '#session/usePullToSync';
import { EmptyState } from '#ui/EmptyState';
import { ErrorMessage } from '#ui/ErrorMessage';
import { Amount } from '#ui/money';
import { Row } from '#ui/Row';
import { Section } from '#ui/Section';
import { Spinner } from '#ui/Spinner';
import { SyncNotice } from '#ui/SyncNotice';
import { Text } from '#ui/Text';

export default function AccountsScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const pullToSync = usePullToSync();
  const bankSync = useBankSync();
  const newTransaction = useNewTransaction();
  const accounts = useEngineData('accounts', loadAccounts, {
    tables: TRANSACTION_TABLES,
  });
  const [isShowingClosed, setIsShowingClosed] = useState(false);

  const open = accounts?.filter(account => !account.isClosed) ?? [];
  const linked = open.filter(account => account.bankLink);
  const closed = accounts?.filter(account => account.isClosed) ?? [];

  return (
    <>
      <Stack.Screen
        options={headerItems({
          right: open.length > 0 ? [newTransaction] : undefined,
        })}
      />
      <ScreenScrollView {...pullToSync}>
        <SyncNotice />
        {accounts == null && <Spinner />}
        {accounts?.length === 0 && (
          <EmptyState
            symbol="accounts"
            title={t('No accounts yet')}
            message={t('Add one for each place your money is.')}
          />
        )}
        {open.length > 0 && (
          <Section>
            <View style={styles.total} accessible>
              <Text variant="subheadline" color="textSecondary">
                <Trans>All accounts</Trans>
              </Text>
              <Amount
                variant="largeTitle"
                value={getTotal(open)}
                tone="negative"
                adjustsFontSizeToFit
              />
            </View>
          </Section>
        )}
        <ErrorMessage message={bankSync.error} />
        {linked.length > 0 && (
          <Section>
            <BankSyncRow
              title={t('Get transactions from the bank')}
              bankSync={bankSync}
              accounts={linked}
            />
          </Section>
        )}
        <AccountSection
          title={t('On budget')}
          accounts={open.filter(account => !account.isOffBudget)}
        />
        <AccountSection
          title={t('Off budget')}
          accounts={open.filter(account => account.isOffBudget)}
        />
        {accounts != null && (
          <Section>
            <Row
              symbol="add"
              title={t('Add account')}
              isAction
              onPress={() => router.push('/new-account')}
            />
            {closed.length > 0 && (
              <Row
                title={
                  isShowingClosed
                    ? t('Hide closed accounts')
                    : t('Show closed accounts')
                }
                isAction
                onPress={() => setIsShowingClosed(!isShowingClosed)}
              />
            )}
          </Section>
        )}
        {isShowingClosed && (
          <AccountSection title={t('Closed')} accounts={closed} />
        )}
      </ScreenScrollView>
    </>
  );
}

type AccountSectionProps = { title: string; accounts: AccountSummary[] };

function AccountSection({ title, accounts }: AccountSectionProps) {
  const router = useRouter();
  if (accounts.length === 0) {
    return null;
  }
  return (
    <Section
      title={title}
      detail={
        <Amount
          variant="footnote"
          color="textSecondary"
          value={getTotal(accounts)}
        />
      }
    >
      {accounts.map(account => (
        <Row
          key={account.id}
          title={account.name}
          isDimmed={account.isClosed}
          value={<Amount value={account.balance} tone="negative" />}
          hasChevron
          onPress={() =>
            router.push({
              pathname: '/accounts/[id]',
              params: { id: account.id },
            })
          }
        />
      ))}
    </Section>
  );
}

function getTotal(accounts: AccountSummary[]) {
  return accounts.reduce((total, account) => total + account.balance, 0);
}

const styles = StyleSheet.create({
  total: { alignItems: 'center', gap: 2, padding: 20 },
});
