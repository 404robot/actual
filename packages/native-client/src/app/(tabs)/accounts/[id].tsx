import { Trans, useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { Stack, useLocalSearchParams, useRouter } from 'expo-router';

import { loadAccounts } from '#data/queries';
import { TRANSACTION_TABLES } from '#data/tables';
import { useEngineData } from '#data/useEngineData';
import { headerItems } from '#navigation/header-items';
import { useNewTransaction } from '#navigation/useNewTransaction';
import { BankSyncRow } from '#session/BankSyncRow';
import { useBankSync } from '#session/useBankSync';
import { TransactionList } from '#transactions/TransactionList';
import { ErrorMessage } from '#ui/ErrorMessage';
import { Amount } from '#ui/money';
import { Row } from '#ui/Row';
import { Section } from '#ui/Section';
import { Text } from '#ui/Text';

export default function AccountScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const bankSync = useBankSync();
  const { id } = useLocalSearchParams<{ id: string }>();
  const newTransaction = useNewTransaction({ accountId: id });
  const accounts = useEngineData('accounts', loadAccounts, {
    tables: TRANSACTION_TABLES,
  });
  const account = accounts?.find(other => other.id === id);

  return (
    <>
      <Stack.Screen
        options={{
          title: account?.name ?? '',
          ...headerItems({
            right: account && [
              {
                label: t('Edit account'),
                symbol: 'edit',
                onPress: () =>
                  router.push({ pathname: '/edit-account', params: { id } }),
              },
              ...(account.isClosed ? [] : [newTransaction]),
            ],
          }),
        }}
      />
      <TransactionList
        filter={{ accountId: id }}
        header={
          <>
            <View style={styles.balance} accessible>
              <Text variant="subheadline" color="textSecondary">
                <Trans>Balance</Trans>
              </Text>
              <Amount
                variant="largeTitle"
                value={account?.balance ?? 0}
                tone="negative"
                adjustsFontSizeToFit
              />
            </View>
            <ErrorMessage message={bankSync.error} />
            {account && !account.isClosed && (
              <Section>
                {account.bankLink && (
                  <BankSyncRow
                    title={t('Get transactions from the bank')}
                    bankSync={bankSync}
                    accounts={[account]}
                  />
                )}
                <Row
                  symbol="cleared"
                  title={t('Reconcile')}
                  hasChevron
                  onPress={() =>
                    router.push({ pathname: '/reconcile', params: { id } })
                  }
                />
              </Section>
            )}
          </>
        }
      />
    </>
  );
}

const styles = StyleSheet.create({
  balance: { alignItems: 'center', gap: 2, padding: 16, marginBottom: 8 },
});
