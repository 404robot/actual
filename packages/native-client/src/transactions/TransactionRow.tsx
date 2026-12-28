import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import type { ListedTransaction } from '#data/queries';
import { formatDay } from '#ui/dates';
import { Amount, useMoneyFormat } from '#ui/money';
import { Symbol } from '#ui/Symbol';
import { Text } from '#ui/Text';
import { useTheme } from '#ui/theme';

type TransactionRowProps = {
  transaction: ListedTransaction;
  isFirst: boolean;
  isLast: boolean;
  hasAccount: boolean;
  onPress: () => void;
};

export function TransactionRow({
  transaction,
  isFirst,
  isLast,
  hasAccount,
  onPress,
}: TransactionRowProps) {
  const { t } = useTranslation();
  const theme = useTheme();
  const format = useMoneyFormat();

  const title = transaction.payeeName || t('No payee');
  const category = transaction.isTransfer
    ? t('Transfer')
    : transaction.isStartingBalance
      ? t('Starting balance')
      : transaction.splitCount > 0
        ? t('Split')
        : (transaction.categoryName ??
          (transaction.isOffBudget ? null : t('Uncategorized')));
  const details = [
    category,
    hasAccount ? transaction.accountName : null,
    transaction.notes,
  ].filter(Boolean);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={[
        title,
        format(transaction.amount),
        formatDay(transaction.date),
        ...details,
        transaction.isCleared ? t('Cleared') : t('Not cleared'),
      ].join(', ')}
      onPress={onPress}
      style={({ pressed }) => [
        styles.row,
        { backgroundColor: pressed ? theme.fill : theme.card },
        isFirst && styles.first,
        isLast && styles.last,
      ]}
    >
      <View style={styles.texts}>
        <Text numberOfLines={1}>{title}</Text>
        {details.length > 0 && (
          <Text variant="subheadline" color="textSecondary" numberOfLines={1}>
            {details.join(' · ')}
          </Text>
        )}
      </View>
      <Amount
        value={transaction.amount}
        color={transaction.amount > 0 ? 'positive' : 'text'}
        hasPlusSign
      />
      <Symbol
        name={transaction.isCleared ? 'cleared' : 'uncleared'}
        size={16}
        color={transaction.isCleared ? theme.positive : theme.textTertiary}
      />
      {!isLast && (
        <View
          style={[styles.separator, { backgroundColor: theme.separator }]}
        />
      )}
    </Pressable>
  );
}

const RADIUS = 24;

const styles = StyleSheet.create({
  row: {
    minHeight: 60,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginHorizontal: 16,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderCurve: 'continuous',
  },
  first: { borderTopLeftRadius: RADIUS, borderTopRightRadius: RADIUS },
  last: { borderBottomLeftRadius: RADIUS, borderBottomRightRadius: RADIUS },
  texts: { flex: 1, gap: 1 },
  separator: {
    position: 'absolute',
    left: 16,
    right: 16,
    bottom: 0,
    height: StyleSheet.hairlineWidth,
  },
});
