import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { send } from '@actual-app/core/native';
import { useLocalSearchParams, useRouter } from 'expo-router';

import { loadBudgetMonth } from '#data/queries';
import { CATEGORY_TABLES } from '#data/tables';
import { useEngineData } from '#data/useEngineData';
import { FormHeader } from '#navigation/FormHeader';
import { ScreenScrollView } from '#navigation/ScreenScrollView';
import { AmountRow } from '#ui/AmountRow';
import { formatMonth } from '#ui/dates';
import { Row } from '#ui/Row';
import { Section } from '#ui/Section';
import { useConfirm } from '#ui/useConfirm';
import { useTask } from '#ui/useTask';

/** What can be done to all categories of a month at once. */
export default function MonthScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const confirm = useConfirm();
  const { isBusy, run } = useTask();
  const { month } = useLocalSearchParams<{ month: string }>();
  const budget = useEngineData(
    `budget-month:${month}`,
    () => loadBudgetMonth(month),
    { tables: CATEGORY_TABLES, followsBudget: true },
  );
  const [typed, setTyped] = useState<number | null>(null);
  const available = Math.max(budget?.toBudget ?? 0, 0);
  const amountToHold = typed ?? available;

  // Each of these replaces what is budgeted now
  const actions = [
    { title: t('Same as last month'), name: 'budget/copy-previous-month' },
    { title: t('Average of the last 3 months'), name: 'budget/set-3month-avg' },
    {
      title: t('Average of the last 12 months'),
      name: 'budget/set-12month-avg',
    },
    { title: t('Set everything to zero'), name: 'budget/set-zero' },
  ] as const;

  return (
    <>
      <FormHeader title={formatMonth(month)} />
      <ScreenScrollView>
        <Section title={t('Budget all categories')}>
          {actions.map(({ title, name }) => (
            <Row
              key={name}
              title={title}
              isAction
              onPress={() =>
                confirm({
                  title,
                  message: t(
                    'This replaces what you budgeted for {{month}} in every category.',
                    { month: formatMonth(month) },
                  ),
                  action: t('Replace'),
                  onConfirm: () =>
                    run(() => send(name, { month }), {
                      onDone: () => router.back(),
                    }),
                })
              }
            />
          ))}
        </Section>
        {budget && !budget.isTracking && (
          <Section
            title={t('Hold for next month')}
            footer={t(
              'Keeps money that is left to budget, and adds it to what you can budget next month.',
            )}
          >
            {available > 0 && (
              <AmountRow
                label={t('Amount')}
                value={amountToHold}
                onChange={amount => setTyped(Math.abs(amount))}
              />
            )}
            {available > 0 && (
              <Row
                title={t('Hold')}
                isAction
                onPress={() => {
                  if (!isBusy && amountToHold > 0) {
                    run(
                      () =>
                        send('budget/hold-for-next-month', {
                          month,
                          amount: Math.min(amountToHold, available),
                        }),
                      { onDone: () => router.back() },
                    );
                  }
                }}
              />
            )}
            {budget.held !== 0 && (
              <Row
                title={t('Release what is held')}
                isAction
                onPress={() =>
                  run(() => send('budget/reset-hold', { month }), {
                    onDone: () => router.back(),
                  })
                }
              />
            )}
            {available === 0 && budget.held === 0 && (
              <Row title={t('Nothing is left to budget')} isDimmed />
            )}
          </Section>
        )}
      </ScreenScrollView>
    </>
  );
}
