import { useState } from 'react';
import { Trans, useTranslation } from 'react-i18next';
import { StyleSheet, Switch, View } from 'react-native';

import { send } from '@actual-app/core/native';
import { useLocalSearchParams, useRouter } from 'expo-router';

import { loadBudgetMonth } from '#data/queries';
import type { BudgetCategory } from '#data/queries';
import { useEngineData } from '#data/useEngineData';
import { AmountInput } from '#ui/AmountInput';
import { Button } from '#ui/Button';
import { formatMonth } from '#ui/dates';
import { FormButton } from '#ui/FormButton';
import { Amount } from '#ui/money';
import { Row } from '#ui/Row';
import { Section } from '#ui/Section';
import { Text } from '#ui/Text';
import { useTheme } from '#ui/theme';

/** The sheet for one category in one month: what it gets, and shortcuts. */
export default function CategorySheet() {
  const theme = useTheme();
  const { categoryId, month } = useLocalSearchParams<{
    categoryId: string;
    month: string;
  }>();
  const budget = useEngineData(
    `category:${categoryId}:${month}`,
    () => loadBudgetMonth(month),
    { tables: ['categories'], followsBudget: true },
  );
  const category = budget?.groups
    .flatMap(group => group.categories)
    .find(({ id }) => id === categoryId);

  return (
    <View style={[styles.sheet, { backgroundColor: theme.groupedBackground }]}>
      {budget && category && (
        <CategoryForm
          category={category}
          month={month}
          isTracking={budget.isTracking}
        />
      )}
    </View>
  );
}

type CategoryFormProps = {
  category: BudgetCategory;
  month: string;
  isTracking: boolean;
};

function CategoryForm({ category, month, isTracking }: CategoryFormProps) {
  const { t } = useTranslation();
  const theme = useTheme();
  const router = useRouter();
  // Null until something was typed, so that it follows the shortcuts
  const [typed, setTyped] = useState<number | null>(null);
  // Envelope budgets give money that came in to categories, not to income
  const canBudget = !category.isIncome || isTracking;

  async function save() {
    if (typed != null && typed !== category.budgeted) {
      await send('budget/budget-amount', {
        category: category.id,
        month,
        amount: typed,
      });
    }
    router.back();
  }

  async function budgetLastMonth() {
    setTyped(null);
    await send('budget/copy-single-month', { month, category: category.id });
  }

  async function budgetAverage() {
    setTyped(null);
    await send('budget/set-n-month-avg', {
      month,
      N: 3,
      category: category.id,
    });
  }

  return (
    <>
      <View style={styles.header}>
        <Text variant="title3" accessibilityRole="header">
          {category.name}
        </Text>
        <Text variant="subheadline" color="textSecondary">
          {formatMonth(month)}
        </Text>
      </View>
      {canBudget && (
        <Section>
          <View style={styles.amount}>
            <Text>
              <Trans>Budgeted</Trans>
            </Text>
            <AmountInput
              accessibilityLabel={t('Budgeted')}
              value={typed ?? category.budgeted}
              onChange={setTyped}
              style={styles.input}
            />
          </View>
          <Row
            title={t('Same as last month')}
            isAction
            onPress={() => void budgetLastMonth()}
          />
          <Row
            title={t('Average of the last 3 months')}
            isAction
            onPress={() => void budgetAverage()}
          />
        </Section>
      )}
      <Section>
        {!category.isIncome && (
          <Row
            title={t('Balance')}
            value={<Amount value={category.balance} tone="both" />}
          />
        )}
        {!category.isIncome && !isTracking && category.balance !== 0 && (
          <Row
            title={
              category.balance < 0 ? t('Cover overspending') : t('Move money')
            }
            isAction
            onPress={() => {
              router.back();
              router.push({
                pathname: '/move-money',
                params: { categoryId: category.id, month },
              });
            }}
          />
        )}
        {!category.isIncome && (
          <Row
            title={t('Roll over overspending')}
            value={
              <Switch
                accessibilityLabel={t('Roll over overspending')}
                value={category.carriesOver}
                trackColor={{ true: theme.accentFill }}
                onValueChange={flag =>
                  void send('budget/set-carryover', {
                    startMonth: month,
                    category: category.id,
                    flag,
                  })
                }
              />
            }
          />
        )}
        <Row
          title={t('Transactions in {{month}}', { month: formatMonth(month) })}
          hasChevron
          onPress={() => {
            router.back();
            router.push({
              pathname: '/category-transactions',
              params: { categoryId: category.id, month, name: category.name },
            });
          }}
        />
      </Section>
      <FormButton>
        <Button label={t('Done')} onPress={() => void save()} />
      </FormButton>
    </>
  );
}

const styles = StyleSheet.create({
  sheet: { paddingTop: 28, paddingBottom: 16, minHeight: 360 },
  header: { alignItems: 'center', gap: 2, marginBottom: 20 },
  amount: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
  },
  input: { flex: 1, textAlign: 'right', paddingVertical: 12 },
});
