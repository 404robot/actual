import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, StyleSheet, Switch, View } from 'react-native';

import * as Haptics from 'expo-haptics';
import { Stack, useRouter } from 'expo-router';

import { headerItems } from '#navigation/header-items';
import { ScreenScrollView } from '#navigation/ScreenScrollView';
import {
  canHaveCategory,
  deleteTransaction,
  isTransfer,
  saveDraft,
} from '#transactions/draft';
import { useDraft } from '#transactions/DraftContext';
import { AmountInput } from '#ui/AmountInput';
import { DateRow } from '#ui/DateRow';
import { formatDay } from '#ui/dates';
import { FieldRow } from '#ui/FieldRow';
import { focusOnceSettled } from '#ui/focus-once-settled';
import { Row } from '#ui/Row';
import { Section } from '#ui/Section';
import { Segments } from '#ui/Segments';
import { useTheme } from '#ui/theme';

export default function TransactionScreen() {
  const { t } = useTranslation();
  const theme = useTheme();
  const router = useRouter();
  const { draft, choices, change } = useDraft();
  const [isSaving, setIsSaving] = useState(false);

  const isReadOnly = draft.isSplit;
  const isNew = draft.id == null;
  const account = choices.accounts.find(({ id }) => id === draft.accountId);
  const category = choices.categoryGroups
    .flatMap(group => group.categories)
    .find(({ id }) => id === draft.categoryId);
  const payeeName =
    draft.payee == null
      ? null
      : 'id' in draft.payee
        ? draft.payee.name
        : draft.payee.newName;

  function close() {
    router.dismissTo('..');
  }

  async function finish(action: () => Promise<void>) {
    setIsSaving(true);
    try {
      await action();
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      close();
    } catch (error) {
      console.error('Could not change the transaction', error);
      setIsSaving(false);
      Alert.alert(t('That did not work'), t('Nothing was changed. Try again.'));
    }
  }

  function save() {
    const start = () => void finish(() => saveDraft(draft, choices));
    if (!draft.isReconciled) {
      start();
      return;
    }
    Alert.alert(
      t('Change a reconciled transaction?'),
      t('The account may not match your bank statement any more.'),
      [
        { text: t('Cancel'), style: 'cancel' },
        { text: t('Change'), onPress: start },
      ],
    );
  }

  function confirmDelete() {
    const { id } = draft;
    if (!id) {
      return;
    }
    Alert.alert(
      t('Delete this transaction?'),
      draft.isReconciled
        ? t('The account may not match your bank statement any more.')
        : undefined,
      [
        { text: t('Cancel'), style: 'cancel' },
        {
          text: t('Delete'),
          style: 'destructive',
          onPress: () => void finish(() => deleteTransaction(id)),
        },
      ],
    );
  }

  return (
    <>
      <Stack.Screen
        options={headerItems({
          left: [
            {
              label: isReadOnly ? t('Close') : t('Cancel'),
              symbol: 'close',
              onPress: close,
            },
          ],
          right: isReadOnly
            ? undefined
            : [
                {
                  label: t('Save'),
                  symbol: 'confirm',
                  isPrimary: true,
                  isDisabled: isSaving || !draft.accountId,
                  onPress: save,
                },
              ],
        })}
      />
      <ScreenScrollView>
        <View
          style={styles.direction}
          pointerEvents={isReadOnly ? 'none' : 'auto'}
        >
          <Segments
            options={[
              { value: 'expense', label: t('Expense') },
              { value: 'income', label: t('Income') },
            ]}
            value={draft.isExpense ? 'expense' : 'income'}
            onChange={value => change({ isExpense: value === 'expense' })}
          />
        </View>
        <Section
          footer={
            isReadOnly
              ? t(
                  'This transaction is split over several categories. Change it in the web or desktop app.',
                )
              : undefined
          }
        >
          <AmountInput
            accessibilityLabel={t('Amount')}
            value={draft.amount}
            onChange={amount => change({ amount: Math.abs(amount) })}
            editable={!isReadOnly}
            ref={isNew ? focusOnceSettled : undefined}
            style={[
              styles.amount,
              !draft.isExpense && draft.amount > 0 && { color: theme.positive },
            ]}
          />
        </Section>
        <Section>
          <Row
            title={t('Payee')}
            value={payeeName ?? t('None')}
            hasChevron={!isReadOnly}
            onPress={
              isReadOnly ? undefined : () => router.push('/transaction/payee')
            }
          />
          {canHaveCategory(draft, choices) ? (
            <Row
              title={t('Category')}
              value={draft.isSplit ? t('Split') : (category?.name ?? t('None'))}
              hasChevron={!isReadOnly}
              onPress={
                isReadOnly
                  ? undefined
                  : () => router.push('/transaction/category')
              }
            />
          ) : (
            <Row
              title={t('Category')}
              value={
                isTransfer(draft, choices) ? t('Transfer') : t('Off budget')
              }
            />
          )}
          <Row
            title={t('Account')}
            value={account?.name ?? t('None')}
            hasChevron={!isReadOnly}
            onPress={
              isReadOnly ? undefined : () => router.push('/transaction/account')
            }
          />
          {isReadOnly ? (
            <Row title={t('Date')} value={formatDay(draft.date)} />
          ) : (
            <DateRow
              label={t('Date')}
              value={draft.date}
              onChange={date => change({ date })}
            />
          )}
        </Section>
        <Section>
          <FieldRow
            label={t('Notes')}
            isLabelHidden
            placeholder={t('Notes')}
            value={draft.notes}
            onChangeText={notes => change({ notes })}
            editable={!isReadOnly}
          />
          <Row
            title={t('Cleared')}
            value={
              <Switch
                accessibilityLabel={t('Cleared')}
                value={draft.isCleared}
                disabled={isReadOnly || draft.isReconciled}
                trackColor={{ true: theme.accentFill }}
                onValueChange={isCleared => change({ isCleared })}
              />
            }
          />
        </Section>
        {!isNew && !isReadOnly && (
          <Section>
            <Row
              title={t('Delete transaction')}
              isDestructive
              onPress={confirmDelete}
            />
          </Section>
        )}
      </ScreenScrollView>
    </>
  );
}

const styles = StyleSheet.create({
  direction: { marginHorizontal: 16, marginBottom: 20 },
  amount: {
    fontSize: 44,
    fontWeight: '700',
    textAlign: 'center',
    paddingVertical: 20,
  },
});
