import { Trans } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { Stack, useLocalSearchParams } from 'expo-router';

import { loadAccounts } from '#data/queries';
import { TRANSACTION_TABLES } from '#data/tables';
import { useEngineData } from '#data/useEngineData';
import { headerItems } from '#navigation/header-items';
import { useNewTransaction } from '#navigation/useNewTransaction';
import { TransactionList } from '#transactions/TransactionList';
import { Amount } from '#ui/money';
import { Text } from '#ui/Text';

export default function AccountScreen() {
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
            right: account && !account.isClosed ? [newTransaction] : undefined,
          }),
        }}
      />
      <TransactionList
        filter={{ accountId: id }}
        header={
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
        }
      />
    </>
  );
}

const styles = StyleSheet.create({
  balance: { alignItems: 'center', gap: 2, padding: 16, marginBottom: 8 },
});
