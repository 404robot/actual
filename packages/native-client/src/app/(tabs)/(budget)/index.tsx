import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { monthUtils } from '@actual-app/core/native';
import { Stack, useRouter } from 'expo-router';

import { loadBudgetBounds, loadBudgetMonth } from '#data/queries';
import type { BudgetCategory, BudgetMonth } from '#data/queries';
import { CATEGORY_TABLES } from '#data/tables';
import { useEngineData } from '#data/useEngineData';
import { headerItems } from '#navigation/header-items';
import { ScreenScrollView } from '#navigation/ScreenScrollView';
import { useNewTransaction } from '#navigation/useNewTransaction';
import { usePullToSync } from '#session/usePullToSync';
import { formatMonth } from '#ui/dates';
import { Amount, useMoneyFormat } from '#ui/money';
import { Row } from '#ui/Row';
import { Section } from '#ui/Section';
import { Spinner } from '#ui/Spinner';
import { SyncNotice } from '#ui/SyncNotice';
import { Text } from '#ui/Text';

export default function BudgetScreen() {
  const { t } = useTranslation();
  const pullToSync = usePullToSync();
  const newTransaction = useNewTransaction();
  const [month, setMonth] = useState(monthUtils.currentMonth());
  const bounds = useEngineData('budget-bounds', loadBudgetBounds, {
    tables: ['transactions'],
  });
  const budget = useEngineData(
    `budget-month:${month}`,
    () => loadBudgetMonth(month),
    { tables: CATEGORY_TABLES, followsBudget: true },
  );

  return (
    <>
      <Stack.Screen
        options={{
          title: formatMonth(month),
          ...headerItems({
            left: [
              {
                label: t('Previous month'),
                symbol: 'previous',
                isDisabled: bounds != null && month <= bounds.start,
                onPress: () => setMonth(monthUtils.prevMonth(month)),
              },
              {
                label: t('Next month'),
                symbol: 'next',
                isDisabled: bounds != null && month >= bounds.end,
                onPress: () => setMonth(monthUtils.nextMonth(month)),
              },
            ],
            right: [
              ...(month === monthUtils.currentMonth()
                ? []
                : [
                    {
                      label: t('Current month'),
                      symbol: 'today',
                      onPress: () => setMonth(monthUtils.currentMonth()),
                    } as const,
                  ]),
              newTransaction,
            ],
          }),
        }}
      />
      <ScreenScrollView {...pullToSync}>
        <SyncNotice />
        {budget ? <Budget budget={budget} /> : <Spinner />}
      </ScreenScrollView>
    </>
  );
}

function Budget({ budget }: { budget: BudgetMonth }) {
  const groups = budget.groups.filter(group => !group.isHidden);
  return (
    <>
      <Summary budget={budget} />
      {[
        ...groups.filter(group => !group.isIncome),
        ...groups.filter(group => group.isIncome),
      ].map(group => (
        <Section
          key={group.id}
          title={group.name}
          detail={
            <Amount
              variant="footnote"
              color="textSecondary"
              tone="negative"
              value={group.isIncome ? group.activity : group.balance}
            />
          }
        >
          {group.categories
            .filter(category => !category.isHidden)
            .map(category => (
              <CategoryRow
                key={category.id}
                category={category}
                month={budget.month}
                isTracking={budget.isTracking}
              />
            ))}
        </Section>
      ))}
    </>
  );
}

function Summary({ budget }: { budget: BudgetMonth }) {
  const { t } = useTranslation();
  const router = useRouter();
  const { isTracking, toBudget, totalIncome, totalSpent, held } = budget;
  // A tracking budget compares what came in with what went out
  const amount = isTracking ? totalIncome + totalSpent : toBudget;
  const label = isTracking
    ? t('Saved')
    : amount < 0
      ? t('Overbudgeted')
      : t('To budget');
  return (
    <Section>
      <View style={styles.summary} accessible>
        <Text variant="subheadline" color="textSecondary">
          {label}
        </Text>
        <Amount
          variant="largeTitle"
          value={amount}
          tone="both"
          adjustsFontSizeToFit
        />
      </View>
      <Row
        title={t('Income')}
        value={<Amount color="textSecondary" value={totalIncome} />}
      />
      <Row
        title={t('Spent')}
        value={<Amount color="textSecondary" value={totalSpent} />}
      />
      {held !== 0 && (
        <Row
          title={t('Held for next month')}
          value={<Amount color="textSecondary" value={held} />}
        />
      )}
      <Row
        title={t('Budget the whole month')}
        isAction
        onPress={() =>
          router.push({ pathname: '/month', params: { month: budget.month } })
        }
      />
    </Section>
  );
}

type CategoryRowProps = {
  category: BudgetCategory;
  month: string;
  isTracking: boolean;
};

function CategoryRow({ category, month, isTracking }: CategoryRowProps) {
  const { t } = useTranslation();
  const router = useRouter();
  const format = useMoneyFormat();
  const amounts = {
    budgeted: format(category.budgeted),
    activity: format(category.activity),
  };
  const subtitle = category.isIncome
    ? isTracking
      ? t('{{budgeted}} budgeted', amounts)
      : undefined
    : t('{{budgeted}} budgeted, {{activity}} spent', {
        ...amounts,
        // Not `-activity`, which turns nothing into -0.00
        activity: format(0 - category.activity),
      });
  return (
    <Row
      title={category.name}
      subtitle={subtitle}
      value={
        <Amount
          value={category.isIncome ? category.activity : category.balance}
          tone={category.isIncome ? 'none' : 'both'}
          color={category.balance === 0 ? 'textSecondary' : 'text'}
        />
      }
      onPress={() =>
        router.push({
          pathname: '/category',
          params: { categoryId: category.id, month },
        })
      }
    />
  );
}

const styles = StyleSheet.create({
  summary: { alignItems: 'center', gap: 2, padding: 20 },
});
