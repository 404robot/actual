import { useDeferredValue, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { Stack } from 'expo-router';

import { headerItems } from '#navigation/header-items';
import { useNewTransaction } from '#navigation/useNewTransaction';
import { TransactionList } from '#transactions/TransactionList';
import { SyncNotice } from '#ui/SyncNotice';
import { useTheme } from '#ui/theme';

export default function TransactionsScreen() {
  const { t } = useTranslation();
  const theme = useTheme();
  const newTransaction = useNewTransaction();
  const [search, setSearch] = useState('');
  const deferredSearch = useDeferredValue(search);

  return (
    <>
      <Stack.Screen
        options={{
          headerSearchBarOptions: {
            placeholder: t('Payee, category, account or note'),
            hideWhenScrolling: false,
            headerIconColor: theme.accent,
            textColor: theme.text,
            hintTextColor: theme.textTertiary,
            tintColor: theme.accent,
            onChangeText: event => setSearch(event.nativeEvent.text),
            onCancelButtonPress: () => setSearch(''),
            onClose: () => setSearch(''),
          },
          ...headerItems({ right: [newTransaction] }),
        }}
      />
      <TransactionList
        filter={{ search: deferredSearch }}
        header={<SyncNotice />}
      />
    </>
  );
}
