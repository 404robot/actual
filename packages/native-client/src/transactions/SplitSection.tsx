import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import { useRouter } from 'expo-router';

import { AmountInput } from '#ui/AmountInput';
import { Icon } from '#ui/Icon';
import { Amount } from '#ui/money';
import { Row } from '#ui/Row';
import { Section } from '#ui/Section';
import { Text } from '#ui/Text';
import { useTheme } from '#ui/theme';

import { canHaveCategory, createSplit, getUnsplitAmount } from './draft';
import type { DraftSplit } from './draft';
import { useDraft } from './DraftContext';

/** The parts of a transaction that belong to different categories. */
export function SplitSection() {
  const { t } = useTranslation();
  const { draft, choices, change } = useDraft();
  const { splits } = draft;
  const rest = getUnsplitAmount(draft);

  if (splits.length === 0) {
    return canHaveCategory(draft, choices) ? (
      <Section>
        <Row
          title={t('Split over several categories')}
          isAction
          onPress={() =>
            change({
              categoryId: null,
              splits: [
                createSplit({
                  categoryId: draft.categoryId,
                  amount: draft.amount,
                }),
                createSplit(),
              ],
            })
          }
        />
      </Section>
    ) : null;
  }

  function giveRestToLast() {
    const last = splits[splits.length - 1];
    change({
      splits: [...splits.slice(0, -1), { ...last, amount: last.amount + rest }],
    });
  }

  function remove(removed: DraftSplit) {
    const kept = splits.filter(({ id }) => id !== removed.id);
    change(
      // One part is no split any more
      kept.length > 1
        ? { splits: kept }
        : { splits: [], categoryId: kept[0]?.categoryId ?? null },
    );
  }

  return (
    <Section
      title={t('Split')}
      footer={
        rest === 0 ? undefined : t('The parts have to add up to the amount.')
      }
    >
      {splits.map(split => (
        <SplitRow key={split.id} split={split} onRemove={() => remove(split)} />
      ))}
      {rest !== 0 && (
        <Row
          title={t('Add the rest to the last part')}
          isAction
          value={<Amount value={rest} color="warning" />}
          onPress={giveRestToLast}
        />
      )}
      <Row
        symbol="add"
        title={t('Add part')}
        isAction
        onPress={() => change({ splits: [...splits, createSplit()] })}
      />
    </Section>
  );
}

type SplitRowProps = { split: DraftSplit; onRemove: () => void };

function SplitRow({ split, onRemove }: SplitRowProps) {
  const { t } = useTranslation();
  const theme = useTheme();
  const router = useRouter();
  const { choices, changeSplit } = useDraft();
  const category = choices.categoryGroups
    .flatMap(group => group.categories)
    .find(({ id }) => id === split.categoryId);
  // A part can go to somebody else, which only the web app can set
  const payee = choices.payees.find(({ id }) => id === split.payeeId);
  const isTransfer = payee?.transferAccountId != null;
  const name = isTransfer
    ? t('Transfer')
    : (category?.name ??
      (split.categoryId ? t('Hidden category') : t('Choose category')));

  return (
    <View style={styles.row}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('Remove {{name}}', { name })}
        hitSlop={10}
        onPress={onRemove}
      >
        <Icon name="remove" color={theme.negative} />
      </Pressable>
      <Pressable
        accessibilityRole="button"
        disabled={isTransfer}
        style={styles.category}
        onPress={() =>
          router.push({
            pathname: '/transaction/category',
            params: { splitId: split.id },
          })
        }
      >
        <Text
          numberOfLines={2}
          color={split.categoryId || isTransfer ? 'text' : 'accent'}
        >
          {name}
        </Text>
        {(payee || split.notes !== '') && (
          <Text variant="subheadline" color="textSecondary" numberOfLines={1}>
            {[payee?.name, split.notes].filter(Boolean).join(' · ')}
          </Text>
        )}
      </Pressable>
      <AmountInput
        accessibilityLabel={t('Amount for {{name}}', { name })}
        value={split.amount}
        onChange={amount => changeSplit(split.id, { amount })}
        style={[styles.amount, { backgroundColor: theme.fill }]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  category: { flex: 1, minHeight: 40, justifyContent: 'center' },
  amount: {
    minWidth: 110,
    textAlign: 'right',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
});
