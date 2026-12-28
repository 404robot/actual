import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { useLocalSearchParams, useRouter } from 'expo-router';

import { moveMoney, TO_BUDGET } from '#data/budget-actions';
import { loadBudgetMonth } from '#data/queries';
import type { BudgetCategory, BudgetMonth } from '#data/queries';
import { CATEGORY_TABLES } from '#data/tables';
import { useEngineData } from '#data/useEngineData';
import { FormHeader } from '#navigation/FormHeader';
import { openPicker } from '#navigation/picker';
import { ScreenScrollView } from '#navigation/ScreenScrollView';
import { AmountRow } from '#ui/AmountRow';
import { Amount, useMoneyFormat } from '#ui/money';
import { Row } from '#ui/Row';
import { Section } from '#ui/Section';
import { useTask } from '#ui/useTask';

/**
 * Moves budgeted money: into a category that was overspent, or out of one that
 * has something left.
 */
export default function MoveMoneyScreen() {
  const { categoryId, month } = useLocalSearchParams<{
    categoryId: string;
    month: string;
  }>();
  const budget = useEngineData(
    `budget-month:${month}`,
    () => loadBudgetMonth(month),
    { tables: CATEGORY_TABLES, followsBudget: true },
  );
  const category = budget?.groups
    .flatMap(group => group.categories)
    .find(({ id }) => id === categoryId);
  return budget && category ? (
    <MoveMoneyForm budget={budget} category={category} />
  ) : (
    <FormHeader title="" />
  );
}

type MoveMoneyFormProps = { budget: BudgetMonth; category: BudgetCategory };

function MoveMoneyForm({ budget, category }: MoveMoneyFormProps) {
  const { t } = useTranslation();
  const router = useRouter();
  const format = useMoneyFormat();
  const { isBusy, run } = useTask();
  // Stays what it was when the sheet opened, also while the money moves
  const [isCovering] = useState(category.balance < 0);
  const [amount, setAmount] = useState(Math.abs(category.balance));
  const [other, setOther] = useState<{ id: string; balance: number } | null>(
    budget.toBudget > 0 || !isCovering
      ? { id: TO_BUDGET, balance: budget.toBudget }
      : null,
  );

  const groups = budget.groups
    .filter(group => !group.isHidden && !group.isIncome)
    .map(group => ({
      ...group,
      categories: group.categories.filter(
        ({ id, isHidden, balance }) =>
          id !== category.id && !isHidden && (!isCovering || balance > 0),
      ),
    }));
  const otherName =
    other?.id === TO_BUDGET
      ? t('To budget')
      : groups
          .flatMap(group => group.categories)
          .find(({ id }) => id === other?.id)?.name;
  const available = isCovering ? (other?.balance ?? 0) : category.balance;

  function choose() {
    openPicker({
      title: isCovering ? t('Take from') : t('Move to'),
      sections: [
        {
          id: TO_BUDGET,
          options:
            isCovering && budget.toBudget <= 0
              ? []
              : [
                  {
                    id: TO_BUDGET,
                    name: t('To budget'),
                    detail: format(budget.toBudget),
                  },
                ],
        },
        ...groups.map(group => ({
          id: group.id,
          title: group.name,
          options: group.categories.map(({ id, name, balance }) => ({
            id,
            name,
            detail: format(balance),
          })),
        })),
      ],
      selectedId: other?.id ?? null,
      isRequired: true,
      hasSearch: true,
      onSelect: option => {
        const chosen = groups
          .flatMap(group => group.categories)
          .find(({ id }) => id === option?.id);
        setOther(
          chosen
            ? { id: chosen.id, balance: chosen.balance }
            : { id: TO_BUDGET, balance: budget.toBudget },
        );
      },
    });
  }

  function save() {
    if (!other) {
      return;
    }
    run(
      () =>
        moveMoney({
          month: budget.month,
          from: isCovering ? other.id : category.id,
          to: isCovering ? category.id : other.id,
          amount,
        }),
      { onDone: () => router.back() },
    );
  }

  return (
    <>
      <FormHeader
        title={isCovering ? t('Cover overspending') : t('Move money')}
        onSave={save}
        isSaveDisabled={isBusy || !other || amount === 0 || amount > available}
      />
      <ScreenScrollView>
        <Section>
          <Row
            title={category.name}
            value={<Amount value={category.balance} tone="both" />}
          />
          <Row
            title={isCovering ? t('Take from') : t('Move to')}
            value={otherName ?? t('Choose')}
            hasChevron
            onPress={choose}
          />
        </Section>
        <Section
          footer={
            other && amount > available
              ? t('Only {{amount}} is available.', {
                  amount: format(available),
                })
              : undefined
          }
        >
          <AmountRow
            label={t('Amount')}
            value={amount}
            onChange={value => setAmount(Math.abs(value))}
          />
        </Section>
      </ScreenScrollView>
    </>
  );
}
