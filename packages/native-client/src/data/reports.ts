import { monthUtils, q } from '@actual-app/core/native';

import { query } from './queries';

export type MonthlyNetWorth = { month: string; amount: number };

/** What all accounts together had at the end of each month. */
export async function loadNetWorth(
  monthCount: number,
): Promise<MonthlyNetWorth[]> {
  const changes = await query<{ month: string; amount: number }>(
    q('transactions')
      .groupBy({ $month: '$date' })
      .select([
        { month: { $month: '$date' } },
        { amount: { $sum: '$amount' } },
      ]),
  );
  return getLastMonths(monthCount).map(month => ({
    month,
    amount: changes
      .filter(change => change.month <= month)
      .reduce((total, change) => total + change.amount, 0),
  }));
}

export type MonthlyCashFlow = {
  month: string;
  income: number;
  /** Without a sign. */
  spent: number;
};

/** Money that came in and went out, without transfers between accounts. */
export async function loadCashFlow(
  monthCount: number,
): Promise<MonthlyCashFlow[]> {
  const months = getLastMonths(monthCount);
  function load(amount: { $gt: number } | { $lt: number }) {
    return query<{ month: string; amount: number }>(
      q('transactions')
        .filter({
          amount,
          date: { $gte: monthUtils.firstDayOfMonth(months[0]) },
          'account.offbudget': false,
          'payee.transfer_acct': null,
        })
        .groupBy({ $month: '$date' })
        .select([
          { month: { $month: '$date' } },
          { amount: { $sum: '$amount' } },
        ]),
    );
  }
  const [income, spent] = await Promise.all([
    load({ $gt: 0 }),
    load({ $lt: 0 }),
  ]);
  return months.map(month => ({
    month,
    income: income.find(row => row.month === month)?.amount ?? 0,
    spent: 0 - (spent.find(row => row.month === month)?.amount ?? 0),
  }));
}

export type CategorySpending = {
  /** Null for what has no category. */
  id: string | null;
  name: string | null;
  spent: number;
};

/** Most first. Categories that got more back than was spent are left out. */
export async function loadSpending(
  monthCount: number,
): Promise<CategorySpending[]> {
  const [start] = getLastMonths(monthCount);
  const transactions = q('transactions').filter({
    $and: [
      { date: { $gte: monthUtils.firstDayOfMonth(start) } },
      { date: { $lte: monthUtils.lastDayOfMonth(monthUtils.currentMonth()) } },
    ],
    'account.offbudget': false,
  });
  const [categories, uncategorized] = await Promise.all([
    query<{ id: string; name: string; amount: number }>(
      transactions
        .filter({ 'category.is_income': false })
        .groupBy(['category.id', 'category.name'])
        .select([
          { id: 'category.id' },
          { name: 'category.name' },
          { amount: { $sum: '$amount' } },
        ]),
    ),
    query<{ amount: number | null }>(
      transactions
        .filter({
          category: null,
          'payee.transfer_acct': null,
          amount: { $lt: 0 },
        })
        .select({ amount: { $sum: '$amount' } }),
    ),
  ]);
  return [
    ...categories,
    { id: null, name: null, amount: uncategorized[0]?.amount ?? 0 },
  ]
    .map(({ amount, ...row }) => ({ ...row, spent: 0 - amount }))
    .filter(({ spent }) => spent > 0)
    .sort((a, b) => b.spent - a.spent);
}

function getLastMonths(count: number): string[] {
  const current = monthUtils.currentMonth();
  return monthUtils.rangeInclusive(
    monthUtils.subMonths(current, count - 1),
    current,
  );
}
