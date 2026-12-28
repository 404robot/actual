import { useState } from 'react';
import type { ReactElement } from 'react';
import { useTranslation } from 'react-i18next';
import {
  ActivityIndicator,
  RefreshControl,
  SectionList,
  StyleSheet,
  View,
} from 'react-native';

import { useRouter } from 'expo-router';

import { loadTransactions } from '#data/queries';
import type { ListedTransaction, TransactionFilter } from '#data/queries';
import { TRANSACTION_TABLES } from '#data/tables';
import { useEngineData } from '#data/useEngineData';
import { GlassScreen, useScrollInsets } from '#navigation/GlassScreen';
import { usePullToSync } from '#session/usePullToSync';
import { formatDay } from '#ui/dates';
import { EmptyState } from '#ui/EmptyState';
import { Text } from '#ui/Text';
import { useTheme } from '#ui/theme';

import { TransactionRow } from './TransactionRow';

const PAGE_SIZE = 60;

type TransactionListProps = {
  filter: TransactionFilter;
  /** Above the first transaction, scrolls along. */
  header?: ReactElement;
};

/** A whole screen of transactions, newest first, in a section for each day. */
export function TransactionList({ filter, header }: TransactionListProps) {
  const { t } = useTranslation();
  const theme = useTheme();
  const router = useRouter();
  const { contentContainerStyle, ...insets } = useScrollInsets();
  const { isRefreshing, onRefresh } = usePullToSync();
  const [limit, setLimit] = useState(PAGE_SIZE);
  const transactions = useEngineData(
    `transactions:${JSON.stringify(filter)}:${limit}`,
    () => loadTransactions(filter, limit),
    { tables: TRANSACTION_TABLES },
  );
  const hasMore = transactions != null && transactions.length >= limit;

  return (
    <GlassScreen>
      <SectionList
        {...insets}
        contentContainerStyle={contentContainerStyle}
        style={{ flex: 1, backgroundColor: theme.groupedBackground }}
        sections={groupByDay(transactions ?? [])}
        keyExtractor={transaction => transaction.id}
        stickySectionHeadersEnabled={false}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        onEndReachedThreshold={1}
        onEndReached={() => {
          if (hasMore) {
            setLimit(limit + PAGE_SIZE);
          }
        }}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={onRefresh}
            tintColor={theme.accent}
            progressViewOffset={contentContainerStyle.paddingTop}
          />
        }
        ListHeaderComponent={header}
        ListEmptyComponent={
          transactions == null ? (
            <ActivityIndicator style={styles.loading} />
          ) : (
            <EmptyState
              symbol={filter.search ? 'search' : 'empty'}
              title={
                filter.search ? t('Nothing found') : t('No transactions yet')
              }
            />
          )
        }
        ListFooterComponent={hasMore ? <ActivityIndicator /> : undefined}
        renderSectionHeader={({ section }) => (
          <Text
            variant="footnote"
            color="textSecondary"
            accessibilityRole="header"
            style={styles.day}
          >
            {formatDay(section.day)}
          </Text>
        )}
        renderSectionFooter={() => <View style={styles.gap} />}
        renderItem={({ item, index, section }) => (
          <TransactionRow
            transaction={item}
            isFirst={index === 0}
            isLast={index === section.data.length - 1}
            hasAccount={filter.accountId == null}
            onPress={() =>
              router.push({
                pathname: '/transaction',
                params: { transactionId: item.id },
              })
            }
          />
        )}
      />
    </GlassScreen>
  );
}

function groupByDay(transactions: ListedTransaction[]) {
  const sections: Array<{ day: string; data: ListedTransaction[] }> = [];
  for (const transaction of transactions) {
    const last = sections.at(-1);
    if (last?.day === transaction.date) {
      last.data.push(transaction);
    } else {
      sections.push({ day: transaction.date, data: [transaction] });
    }
  }
  return sections;
}

const styles = StyleSheet.create({
  loading: { marginTop: 40 },
  day: { marginHorizontal: 32, paddingBottom: 7, fontWeight: '600' },
  gap: { height: 24 },
});
