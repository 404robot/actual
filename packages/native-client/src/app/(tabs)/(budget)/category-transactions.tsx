import { Stack, useLocalSearchParams } from 'expo-router';

import { headerItems } from '#navigation/header-items';
import { useNewTransaction } from '#navigation/useNewTransaction';
import { TransactionList } from '#transactions/TransactionList';

export default function CategoryTransactionsScreen() {
  const { categoryId, month, name } = useLocalSearchParams<{
    categoryId: string;
    month: string;
    name: string;
  }>();
  const newTransaction = useNewTransaction({ categoryId });
  return (
    <>
      <Stack.Screen
        options={{ title: name, ...headerItems({ right: [newTransaction] }) }}
      />
      <TransactionList filter={{ categoryId, month }} />
    </>
  );
}
