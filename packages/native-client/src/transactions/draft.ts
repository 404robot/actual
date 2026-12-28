import { monthUtils, q, send } from '@actual-app/core/native';

type Transaction = Awaited<ReturnType<typeof fetchTransaction>>;

/** A transaction while it is being entered or changed. */
export type Draft = {
  /** Null until it was saved for the first time. */
  id: string | null;
  accountId: string | null;
  payee: { id: string; name: string } | { newName: string } | null;
  categoryId: string | null;
  isExpense: boolean;
  /** Without a sign. */
  amount: number;
  date: string;
  notes: string;
  isCleared: boolean;
  /** Locked in by a reconciliation. */
  isReconciled: boolean;
  /** Splits can only be looked at. */
  isSplit: boolean;
};

export type DraftAccount = {
  id: string;
  name: string;
  isOffBudget: boolean;
  isClosed: boolean;
};

export type DraftPayee = {
  id: string;
  name: string;
  /** The other account, for payees that stand for a transfer. */
  transferAccountId: string | null;
};

export type DraftCategoryGroup = {
  id: string;
  name: string;
  categories: Array<{ id: string; name: string }>;
};

/** What the fields can be set to. */
export type DraftChoices = {
  accounts: DraftAccount[];
  payees: DraftPayee[];
  categoryGroups: DraftCategoryGroup[];
};

export async function loadDraftChoices(): Promise<DraftChoices> {
  const [accounts, payees, categories] = await Promise.all([
    send('accounts-get'),
    send('payees-get'),
    send('get-categories'),
  ]);
  const accountNames = new Map(accounts.map(({ id, name }) => [id, name]));
  return {
    accounts: accounts.map(account => ({
      id: account.id,
      name: account.name,
      isOffBudget: Boolean(account.offbudget),
      isClosed: Boolean(account.closed),
    })),
    payees: payees.map(payee => ({
      id: payee.id,
      name:
        (payee.transfer_acct && accountNames.get(payee.transfer_acct)) ||
        payee.name,
      transferAccountId: payee.transfer_acct ?? null,
    })),
    categoryGroups: categories.grouped
      .filter(group => !group.hidden)
      .map(group => ({
        id: group.id,
        name: group.name,
        categories: (group.categories ?? [])
          .filter(category => !category.hidden)
          .map(({ id, name }) => ({ id, name })),
      })),
  };
}

export function createDraft(
  { accounts }: DraftChoices,
  start: { accountId?: string; categoryId?: string },
): Draft {
  const open = accounts.filter(account => !account.isClosed);
  const account =
    open.find(({ id }) => id === start.accountId) ??
    open.find(({ isOffBudget }) => !isOffBudget) ??
    open[0];
  return {
    id: null,
    accountId: account?.id ?? null,
    payee: null,
    categoryId: start.categoryId ?? null,
    isExpense: true,
    amount: 0,
    date: monthUtils.currentDay(),
    notes: '',
    isCleared: false,
    isReconciled: false,
    isSplit: false,
  };
}

async function fetchTransaction(id: string) {
  const { data } = await send(
    'query',
    q('transactions')
      .filter({ id })
      .options({ splits: 'all' })
      .select('*')
      .serialize(),
  );
  return (
    data as Array<{
      id: string;
      account: string;
      payee: string | null;
      category: string | null;
      amount: number;
      date: string;
      notes: string | null;
      cleared: boolean;
      reconciled: boolean;
      is_parent: boolean;
      is_child: boolean;
    }>
  ).at(0);
}

export async function loadDraft(
  id: string,
  { payees }: DraftChoices,
): Promise<Draft | null> {
  const transaction: Transaction = await fetchTransaction(id);
  if (!transaction) {
    return null;
  }
  const payee = payees.find(other => other.id === transaction.payee);
  return {
    id: transaction.id,
    accountId: transaction.account,
    payee: payee ? { id: payee.id, name: payee.name } : null,
    categoryId: transaction.category,
    isExpense: transaction.amount <= 0,
    amount: Math.abs(transaction.amount),
    date: transaction.date,
    notes: transaction.notes ?? '',
    isCleared: transaction.cleared,
    isReconciled: transaction.reconciled,
    isSplit: transaction.is_parent || transaction.is_child,
  };
}

function getTransferAccount(draft: Draft, choices: DraftChoices) {
  const { payee } = draft;
  if (!payee || !('id' in payee)) {
    return null;
  }
  const { transferAccountId } =
    choices.payees.find(({ id }) => id === payee.id) ?? {};
  return (
    choices.accounts.find(account => account.id === transferAccountId) ?? null
  );
}

export function isTransfer(draft: Draft, choices: DraftChoices): boolean {
  return getTransferAccount(draft, choices) != null;
}

/**
 * Only money that leaves or enters the budget has a category: nothing off
 * budget, and no transfers between two accounts on budget.
 */
export function canHaveCategory(draft: Draft, choices: DraftChoices): boolean {
  const account = choices.accounts.find(({ id }) => id === draft.accountId);
  const transferAccount = getTransferAccount(draft, choices);
  return (
    !account?.isOffBudget &&
    (transferAccount == null || transferAccount.isOffBudget)
  );
}

function toFields(draft: Draft, payeeId: string | null, accountId: string) {
  return {
    account: accountId,
    date: draft.date,
    amount: draft.isExpense ? -draft.amount : draft.amount,
    payee: payeeId,
    notes: draft.notes.trim(),
    cleared: draft.isCleared,
  };
}

/** Lets the rules of the budget fill in what is still empty. */
export async function applyRules(draft: Draft): Promise<Draft> {
  const payeeId = draft.payee && 'id' in draft.payee ? draft.payee.id : null;
  if (!draft.accountId || !payeeId) {
    return draft;
  }
  const result = await send('rules-run', {
    transaction: {
      id: draft.id ?? 'temp',
      ...toFields(draft, payeeId, draft.accountId),
      category: draft.categoryId ?? undefined,
    },
  });
  return {
    ...draft,
    categoryId: draft.categoryId ?? result.category ?? null,
    notes: draft.notes || (result.notes ?? ''),
  };
}

export async function saveDraft(draft: Draft, choices: DraftChoices) {
  const { accountId, payee } = draft;
  if (!accountId || draft.isSplit) {
    return;
  }
  const payeeId = !payee
    ? null
    : 'id' in payee
      ? payee.id
      : await send('payee-create', { name: payee.newName });
  const transaction = {
    id: draft.id ?? crypto.randomUUID(),
    ...toFields(draft, payeeId, accountId),
    // The engine tells "no category" from "leave it as it is" by null
    category: (canHaveCategory(draft, choices) ? draft.categoryId : null) as
      | string
      | undefined,
  };
  const { 'learn-categories': learnCategories = 'true' } =
    await send('preferences/get');
  await send('transactions-batch-update', {
    [draft.id ? 'updated' : 'added']: [transaction],
    learnCategories: String(learnCategories) === 'true',
  });
}

export async function deleteTransaction(id: string) {
  await send('transactions-batch-update', { deleted: [{ id }] });
}
