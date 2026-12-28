import { useDeferredValue, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { Stack, useRouter } from 'expo-router';

import { loadSchedules } from '#data/schedules';
import { SCHEDULE_TABLES } from '#data/tables';
import { useEngineData } from '#data/useEngineData';
import { headerItems } from '#navigation/header-items';
import { useNewTransaction } from '#navigation/useNewTransaction';
import { TransactionList } from '#transactions/TransactionList';
import { Row } from '#ui/Row';
import { Section } from '#ui/Section';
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
        header={
          <>
            <SyncNotice />
            {search === '' && <SchedulesLink />}
          </>
        }
      />
    </>
  );
}

function SchedulesLink() {
  const { t } = useTranslation();
  const router = useRouter();
  const schedules = useEngineData('schedules', loadSchedules, {
    tables: SCHEDULE_TABLES,
  });
  if (!schedules?.some(({ status }) => status !== 'completed')) {
    return null;
  }
  const due = schedules.filter(
    ({ status }) => status === 'due' || status === 'missed',
  ).length;
  return (
    <Section>
      <Row
        symbol="schedule"
        title={t('Schedules')}
        value={due > 0 ? t('{{amount}} due', { amount: due }) : undefined}
        hasChevron
        onPress={() => router.push('/transactions/schedules')}
      />
    </Section>
  );
}
