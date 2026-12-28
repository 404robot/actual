import { monthUtils, q, send } from '@actual-app/core/native';

export type AccountSummary = {
  id: string;
  name: string;
  isOffBudget: boolean;
  isClosed: boolean;
  balance: number;
  /** Set for accounts that get their transactions from a bank. */
  bankLink: { needsAttention: boolean } | null;
};

type Row = Record<string, unknown>;

export async function query<T>(builder: ReturnType<typeof q>): Promise<T[]> {
  const { data } = await send('query', builder.serialize());
  return data as T[];
}

export async function loadAccounts(): Promise<AccountSummary[]> {
  const [accounts, balances] = await Promise.all([
    send('accounts-get'),
    query<{ account: string; total: number }>(
      q('transactions')
        .options({ splits: 'none' })
        .groupBy('account')
        .select(['account', { total: { $sum: '$amount' } }]),
    ),
  ]);
  const totals = new Map(balances.map(row => [row.account, row.total]));
  return accounts.map(account => ({
    id: account.id,
    name: account.name,
    isOffBudget: Boolean(account.offbudget),
    isClosed: Boolean(account.closed),
    balance: totals.get(account.id) ?? 0,
    bankLink:
      account.account_id && account.bankId
        ? {
            needsAttention:
              account.bank_sync_status === 'reauth-required' ||
              account.bank_sync_status === 'attention-required',
          }
        : null,
  }));
}

export type ListedTransaction = {
  id: string;
  date: string;
  amount: number;
  notes: string | null;
  isCleared: boolean;
  isTransfer: boolean;
  isStartingBalance: boolean;
  isOffBudget: boolean;
  payeeName: string | null;
  categoryName: string | null;
  accountName: string;
  splitCount: number;
};

export type TransactionFilter = {
  accountId?: string;
  categoryId?: string;
  month?: string;
  search?: string;
};

export async function loadTransactions(
  { accountId, categoryId, month, search }: TransactionFilter,
  limit: number,
): Promise<ListedTransaction[]> {
  const conditions: Row[] = [];
  if (accountId) {
    conditions.push({ account: accountId });
  }
  if (categoryId) {
    conditions.push({ category: categoryId });
  }
  if (month) {
    conditions.push(
      { date: { $gte: monthUtils.firstDayOfMonth(month) } },
      { date: { $lte: monthUtils.lastDayOfMonth(month) } },
    );
  }
  const text = search?.trim();
  if (text) {
    const like = { $like: `%${text}%` };
    conditions.push({
      $or: [
        { 'payee.name': like },
        { notes: like },
        { 'category.name': like },
        { 'account.name': like },
      ],
    });
  }

  const rows = await query<{
    id: string;
    date: string;
    amount: number;
    notes: string | null;
    cleared: boolean;
    transfer_id: string | null;
    starting_balance_flag: boolean;
    payeeName: string | null;
    categoryName: string | null;
    accountName: string;
    isOffBudget: boolean;
    subtransactions?: Array<{ payeeName?: string | null }>;
  }>(
    q('transactions')
      .filter({ $and: conditions })
      .options({ splits: 'grouped' })
      .select([
        '*',
        { payeeName: 'payee.name' },
        { categoryName: 'category.name' },
        { accountName: 'account.name' },
        { isOffBudget: 'account.offbudget' },
      ])
      .orderBy([{ date: 'desc' }, { sort_order: 'desc' }, 'id'])
      .limit(limit),
  );

  return rows.map(row => ({
    id: row.id,
    date: row.date,
    amount: row.amount,
    notes: row.notes,
    isCleared: row.cleared,
    isTransfer: row.transfer_id != null,
    isStartingBalance: row.starting_balance_flag,
    isOffBudget: Boolean(row.isOffBudget),
    // The web app moves the payee of a split to its parts
    payeeName: row.payeeName ?? row.subtransactions?.[0]?.payeeName ?? null,
    categoryName: row.categoryName,
    accountName: row.accountName,
    splitCount: row.subtransactions?.length ?? 0,
  }));
}

export type BudgetCategory = {
  id: string;
  name: string;
  isHidden: boolean;
  isIncome: boolean;
  budgeted: number;
  // Money spent (negative), or received for an income category
  activity: number;
  balance: number;
  carriesOver: boolean;
};

export type BudgetGroup = Omit<BudgetCategory, 'carriesOver'> & {
  categories: BudgetCategory[];
};

export type BudgetMonth = {
  month: string;
  isTracking: boolean;
  toBudget: number;
  totalIncome: number;
  totalSpent: number;
  /** Money of this month that is kept for the next one. */
  held: number;
  groups: BudgetGroup[];
};

type ApiFigures = {
  id: string;
  name: string;
  hidden?: boolean;
  is_income?: boolean;
  budgeted?: number;
  spent?: number;
  received?: number;
  balance?: number;
  carryover?: boolean | number;
};

function toFigures(figures: ApiFigures) {
  return {
    id: figures.id,
    name: figures.name,
    isHidden: Boolean(figures.hidden),
    isIncome: Boolean(figures.is_income),
    budgeted: figures.budgeted ?? 0,
    activity: figures.spent ?? figures.received ?? 0,
    balance: figures.balance ?? 0,
  };
}

export async function loadBudgetMonth(month: string): Promise<BudgetMonth> {
  const [result, prefs] = await Promise.all([
    send('api/budget-month', { month }),
    send('preferences/get'),
  ]);
  return {
    month,
    isTracking: prefs.budgetType === 'tracking',
    toBudget: result.toBudget,
    totalIncome: result.totalIncome,
    totalSpent: result.totalSpent,
    held: result.forNextMonth ?? 0,
    groups: (
      result.categoryGroups as unknown as Array<
        ApiFigures & { categories: ApiFigures[] }
      >
    ).map(group => ({
      ...toFigures(group),
      categories: group.categories.map(category => ({
        ...toFigures(category),
        carriesOver: Boolean(category.carryover),
      })),
    })),
  };
}

export async function loadBudgetBounds() {
  return send('get-budget-bounds');
}
